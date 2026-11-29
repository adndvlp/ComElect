import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import type Stripe from "stripe";
import { z } from "zod";
import { CommerceError } from "./http";
import { applyPayment, type CheckoutRecord } from "./store";
import { stripePayment, type StripeProvider } from "./stripe";

const supportedEvents = new Set<Stripe.Event.Type>([
  "payment_intent.succeeded", "payment_intent.processing", "payment_intent.payment_failed", "payment_intent.canceled",
]);
const referenceSchema = z.uuid();

async function getIntent(provider: StripeProvider, order: CheckoutRecord) {
  const { paymentIntents } = provider.client;
  if (order.provider_intent_id) return paymentIntents.retrieve(order.provider_intent_id);
  // Stripe can remove idempotency keys after 24 hours. Leave a safe margin for retries.
  if (Date.now() - Date.parse(order.created_at) >= 23 * 60 * 60 * 1000) return null;
  return paymentIntents.create({
    amount: order.snapshot.totalMinor, currency: order.snapshot.currency.toLowerCase(),
    payment_method_types: ["card"], metadata: { checkout_reference: order.id },
  }, { idempotencyKey: `comelect:create:${order.id}` });
}

export async function openPayment(payload: Payload, provider: StripeProvider, order: CheckoutRecord) {
  if (order.reservation_state === "consumed") return { reference: order.id };
  if (order.reservation_state === "released" || Date.parse(order.expires_at) <= Date.now()) {
    throw new CommerceError(409, "reservation_expired", "La reserva venció. Consulta el estado de tu pedido.");
  }
  let intent: Stripe.PaymentIntent | null;
  try {
    intent = await getIntent(provider, order);
  } catch {
    throw new CommerceError(503, "payment_unavailable", "No pudimos conectar con el servicio de pago. Puedes volver a intentar.");
  }
  if (!intent) throw new CommerceError(409, "payment_under_review", "Estamos verificando el pago de este pedido.");

  const saved = await applyPayment(payload, stripePayment(intent));
  if (saved.reservation_state !== "held" || Date.parse(saved.expires_at) <= Date.now()
    || !["requires_payment_method", "requires_confirmation", "requires_action"].includes(intent.status)) {
    return { reference: saved.id };
  }
  return { reference: saved.id, clientSecret: intent.client_secret, publishableKey: provider.publishableKey };
}

export async function acceptStripeEvent(payload: Payload, provider: StripeProvider, event: Stripe.Event) {
  if (event.type === "charge.refunded") {
    const charge = event.data.object;
    const intentId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
    if (!intentId) return;
    const intent = await provider.client.paymentIntents.retrieve(intentId);
    const snapshot = stripePayment(intent);
    if (!snapshot.reference) return;
    referenceSchema.parse(snapshot.reference);
    if (!charge.paid || charge.currency !== snapshot.currency || charge.amount !== snapshot.amount || charge.amount_refunded <= 0) {
      throw new CommerceError(400, "refund_mismatch", "El reembolso no coincide con el pago.");
    }
    await applyPayment(payload, snapshot, { id: event.id, type: event.type, refunded: charge.amount_refunded });
    return;
  }
  if (!supportedEvents.has(event.type) || event.data.object.object !== "payment_intent") return;
  const snapshot = stripePayment(event.data.object, event.type);
  if (!snapshot.reference) return;
  referenceSchema.parse(snapshot.reference);
  await applyPayment(payload, snapshot, { id: event.id, type: event.type });
}

export async function reconcileCheckouts(payload: Payload, provider: StripeProvider) {
  await payload.db.drizzle.execute(sql`
    WITH stale AS (
      SELECT q.id FROM commerce_quotes q WHERE q.expires_at < now() - interval '1 day'
        AND NOT EXISTS (SELECT 1 FROM commerce_checkouts c WHERE c.id = q.id)
      ORDER BY q.expires_at LIMIT 1000 FOR UPDATE OF q SKIP LOCKED
    )
    DELETE FROM commerce_quotes q USING stale WHERE q.id = stale.id
  `);
  // The database claim survives restarts and prevents another replica from taking the same work immediately.
  const { rows } = await payload.db.drizzle.execute<CheckoutRecord>(sql`
    WITH due AS (
      SELECT id FROM commerce_checkouts WHERE reservation_state = 'held' AND next_check_at <= now()
        AND (expires_at <= now() OR (provider_intent_id IS NULL AND created_at <= now() - interval '2 minutes'))
      ORDER BY next_check_at, expires_at FOR UPDATE SKIP LOCKED LIMIT 16
    ), claimed AS (
      UPDATE commerce_checkouts c SET next_check_at = now() + interval '2 minutes'
      FROM due WHERE c.id = due.id RETURNING c.*
    )
    SELECT c.*, q.snapshot FROM claimed c JOIN commerce_quotes q ON q.id = c.id
  `);
  await Promise.all(rows.map(async (order) => {
    if (Date.parse(order.expires_at) <= Date.now()) {
      await payload.db.drizzle.execute(sql`
        UPDATE orders SET requires_payment_review = true WHERE id = ${order.order_id}
          AND payment_status IN ('pending', 'processing', 'failed')
      `);
    }
    try {
      let intent = await getIntent(provider, order);
      if (!intent) return;
      const saved = await applyPayment(payload, stripePayment(intent));
      if (saved.reservation_state === "held" && Date.parse(saved.expires_at) <= Date.now()
        && ["requires_payment_method", "requires_confirmation", "requires_action", "requires_capture"].includes(intent.status)) {
        intent = await provider.client.paymentIntents.cancel(intent.id, { cancellation_reason: "abandoned" }, {
          idempotencyKey: `comelect:cancel:${order.id}`,
        });
        await applyPayment(payload, stripePayment(intent));
      }
    } catch {
      console.error("Commerce reconciliation will retry", { reference: order.id });
    }
  }));
}
