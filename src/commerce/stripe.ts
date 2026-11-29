import Stripe from "stripe";
import { CommerceError } from "./http";
import type { PaymentSnapshot } from "./payment-state";

export function stripeProvider() {
  if (process.env.PAYMENT_PROVIDER !== "stripe") {
    throw new CommerceError(503, "payments_disabled", "El pago en línea aún no está disponible.");
  }
  const key = process.env.STRIPE_SECRET_KEY;
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const live = key?.startsWith("sk_live_") ?? false;
  const mode = live ? "live" : "test";
  if (!key?.startsWith(`sk_${mode}_`) || !publishableKey?.startsWith(`pk_${mode}_`) || !webhookSecret?.startsWith("whsec_")) {
    throw new CommerceError(503, "payments_unconfigured", "El pago en línea aún no está disponible.");
  }
  return {
    client: new Stripe(key, { timeout: 12_000, maxNetworkRetries: 1 }),
    publishableKey, webhookSecret, live,
  };
}

export type StripeProvider = ReturnType<typeof stripeProvider>;

export function stripePayment(intent: Stripe.PaymentIntent, eventType?: Stripe.Event.Type): PaymentSnapshot {
  const state = intent.status === "succeeded" || intent.status === "canceled" || intent.status === "processing"
    ? intent.status : eventType === "payment_intent.payment_failed" ? "failed" : "pending";
  return {
    id: intent.id, reference: intent.metadata.checkout_reference ?? "", amount: intent.amount,
    received: intent.amount_received, currency: intent.currency, state,
  };
}

export function verifyStripeEvent(provider: StripeProvider, body: Buffer, signature: string | null) {
  if (!signature) throw new CommerceError(400, "invalid_signature", "Firma de pago inválida.");
  let event: Stripe.Event;
  try {
    event = provider.client.webhooks.constructEvent(body, signature, provider.webhookSecret);
  } catch {
    throw new CommerceError(400, "invalid_signature", "Firma de pago inválida.");
  }
  if (event.livemode !== provider.live || event.account || event.context) {
    throw new CommerceError(400, "wrong_payment_scope", "El evento no corresponde a esta tienda.");
  }
  return event;
}
