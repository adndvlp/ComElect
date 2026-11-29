import { createHash, randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import type { Order } from "@/payload-types";
import { withCommerceTransaction } from "./database";
import { CommerceError } from "./http";
import type { CartLine, CheckoutInput } from "./inputs";
import { minorUnits, priceCheckout, type CheckoutQuote } from "./pricing";
import { minorToMajor, toMinor, type Currency } from "./money";
import type { VariantOption } from "./variant-options";
import { paymentTransition, validatePayment, type PaymentSnapshot, type Reservation } from "./payment-state";
import { enqueueTracking } from "./tracking";

type Database = Pick<PostgresAdapter["drizzle"], "execute">;
export type Buyer = {
  owner: string;
  sessionOwner?: string;
  user?: NonNullable<Awaited<ReturnType<Payload["auth"]>>["user"]>;
};

type PricedProduct = {
  id: number; title: string; price_minor: number; available: number; sizes: string[];
  variant_id: number; sku: string; is_base: boolean; options: VariantOption[];
  allows_personalization: boolean; standard: string; official: string; catalog_currency: Currency;
};
type SettingsRow = {
  shipping: string; threshold: string | null; product_tax: number; shipping_tax: number; reserve_minutes: number;
  currency: Currency; country: string;
};
type StoredQuote = { id: string; snapshot: CheckoutQuote; expires_at: string };
export type CheckoutRecord = {
  id: string; order_id: number; owner: string; payment_status: Order["paymentStatus"];
  status: Order["status"]; order_number: string; tracking_number: string | null;
  expires_at: string; created_at: string; provider_intent_id: string | null; requires_payment_review: boolean;
  retry_key: string; request_hash: string; snapshot: CheckoutQuote;
  reservation_state: Reservation; provider_refunded_minor: number;
};

const checkoutSelection = sql`SELECT c.*, q.snapshot, o.payment_status, o.status, o.order_number,
    o.tracking_number, o.requires_payment_review
  FROM commerce_checkouts c JOIN commerce_quotes q ON q.id = c.id JOIN orders o ON o.id = c.order_id`;

export async function readCheckout(db: Database, id: string, lock = false) {
  const result = await db.execute<CheckoutRecord>(sql`
    ${checkoutSelection} WHERE c.id = ${id} ${lock ? sql`FOR UPDATE OF c, o` : sql``}
  `);
  return result.rows[0];
}

export function missingOrder() {
  return new CommerceError(404, "order_not_found", "No se encontró el pedido.");
}

async function currentPrice(db: Database, lines: CartLine[], lock: boolean) {
  const ids = [...new Set(lines.map((line) => line.productId))];
  const idList = sql.join(ids.map((id) => sql`${id}`), sql`, `);
  const settings = (await db.execute<SettingsRow>(sql`
    SELECT shipping_cost::text AS shipping, shipping_free_shipping_threshold::text AS threshold,
      region_currency AS currency, coalesce(region_country, 'MX') AS country,
      coalesce(commerce_product_tax_bps, 1600)::integer AS product_tax,
      coalesce(commerce_shipping_tax_bps, 1600)::integer AS shipping_tax,
      coalesce(commerce_reservation_minutes, 60)::integer AS reserve_minutes
    FROM site_settings ORDER BY id LIMIT 1
  `)).rows[0];
  if (settings && settings.country !== "MX") {
    throw new CommerceError(503, "shipping_unavailable", "Esta tienda todavía no tiene un destino de envío admitido.");
  }
  const currency = settings?.currency ?? "MXN";
  const products = await db.execute<PricedProduct>(sql`
    SELECT p.id, p.title, v.price_minor::integer, v.id AS variant_id, v.sku, v.is_base,
      floor(CASE WHEN v.is_base THEN p.stock - p.commerce_reserved ELSE v.stock - v.reserved END)::integer AS available,
      p.allows_personalization, p.catalog_currency, coalesce(p.personalization_standard_price, 0)::text AS standard,
      coalesce(p.personalization_official_price, 0)::text AS official,
      coalesce((SELECT jsonb_agg(s.size ORDER BY s._order) FROM products_sizes s WHERE s._parent_id = p.id AND v.is_base), '[]') AS sizes,
      coalesce((SELECT jsonb_agg(jsonb_build_object('name', a.name, 'value', a.value) ORDER BY a._order)
        FROM product_variants_options a WHERE a._parent_id = v.id), '[]') AS options
    FROM products p JOIN product_variants v ON v.product_id = p.id
    WHERE p.id IN (${idList}) AND p.is_active IS TRUE AND v.is_active IS TRUE AND v.currency = ${currency}
    ORDER BY p.id, v.id ${lock ? sql`FOR UPDATE OF p, v` : sql``}
  `);

  const snapshot = priceCheckout(lines, products.rows.map((p) => ({
    id: p.id, variantId: p.variant_id, isBase: p.is_base, sku: p.sku, title: p.title,
    options: p.options, active: true, priceMinor: p.price_minor,
    available: p.available, sizes: p.sizes,
    personalization: p.allows_personalization && p.is_base && p.catalog_currency === currency
      ? { standard: currency === "MXN" ? minorUnits(p.standard) : toMinor(p.standard, currency),
        official: currency === "MXN" ? minorUnits(p.official) : toMinor(p.official, currency) } : null,
  })), {
    currency,
    shippingMinor: toMinor(settings?.shipping ?? 150, currency),
    freeThresholdMinor: toMinor(settings?.threshold ?? 0, currency),
    productTaxBps: settings?.product_tax ?? 1600, shippingTaxBps: settings?.shipping_tax ?? 1600,
  });
  const minimum = { MXN: 1000, USD: 50, JPY: 50 }[currency];
  if (snapshot.totalMinor < minimum) {
    throw new CommerceError(400, "total_too_small", `El pago con tarjeta requiere un total de al menos ${minorToMajor(minimum, currency)} ${currency}.`);
  }
  return { snapshot, reserveMinutes: settings?.reserve_minutes ?? 60 };
}

export async function saveQuote(payload: Payload, buyer: Buyer, lines: CartLine[]) {
  const db = payload.db.drizzle;
  const { snapshot } = await currentPrice(db, lines, false);
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await db.execute(sql`
    INSERT INTO commerce_quotes (id, owner, snapshot, expires_at)
    VALUES (${id}, ${buyer.owner}, ${JSON.stringify(snapshot)}::jsonb, ${expiresAt.toISOString()})
  `);
  return { id, ...snapshot, expiresAt };
}

export async function reserveCheckout(payload: Payload, buyer: Buyer, input: CheckoutInput, retryKey: string) {
  return withCommerceTransaction(payload, async (db, req) => {
    // Serialize retry keys even if the incoming requests name different quotes.
    await db.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${buyer.owner + retryKey}::text, 0))`);
    const quote = (await db.execute<StoredQuote>(sql`
      SELECT * FROM commerce_quotes WHERE id = ${input.quoteId} AND owner = ${buyer.owner} FOR UPDATE
    `)).rows[0];
    if (!quote) throw new CommerceError(404, "quote_not_found", "Vuelve a calcular el total de tu pedido.");
    const normalized = { ...input, email: buyer.user?.email ?? input.email };
    const requestHash = createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
    const existing = (await db.execute<CheckoutRecord>(sql`
      ${checkoutSelection} WHERE c.id = ${quote.id} OR (c.owner = ${buyer.owner} AND c.retry_key = ${retryKey})
    `)).rows[0];
    if (existing) {
      if (existing.id === quote.id && existing.retry_key === retryKey && existing.request_hash === requestHash) return existing;
      throw new CommerceError(409, "checkout_conflict", "Esta cotización ya se usó. Vuelve a calcular el total.");
    }
    if (Date.parse(quote.expires_at) <= Date.now()) {
      throw new CommerceError(409, "quote_expired", "La cotización venció. Vuelve a calcular el total.");
    }
    const items = quote.snapshot.lines.map(({ productId, variantId, quantity, size, personalization }) => ({
      productId, quantity, ...(variantId ? { variantId } : {}), ...(size ? { size } : {}), ...(personalization ? { personalization } : {}),
    }));
    const { snapshot, reserveMinutes } = await currentPrice(db, items, true);
    if (!isDeepStrictEqual(snapshot, quote.snapshot)) {
      throw new CommerceError(409, "quote_changed", "Cambió el precio. Revisa el nuevo total antes de pagar.");
    }

    const amount = (minor: number) => minorToMajor(minor, snapshot.currency);
    const order = await payload.create({
      collection: "orders", overrideAccess: true, req, depth: 0,
      data: {
        orderNumber: `ORD-${randomUUID().toUpperCase()}`,
        customer: buyer.user?.id,
        guestEmail: buyer.user ? undefined : normalized.email,
        guestName: buyer.user ? undefined : `${input.firstName} ${input.lastName}`,
        guestPhone: buyer.user ? undefined : input.phone,
        shippingAddress: { ...input.address, recipient: `${input.firstName} ${input.lastName}`, phone: input.phone },
        status: "pending", paymentStatus: "pending",
        items: snapshot.lines.map((line) => ({
          product: line.productId, variant: line.variantId, titleSnapshot: line.title, skuSnapshot: line.sku,
          quantity: line.quantity, price: amount(line.priceMinor), size: line.size,
          personalization: line.personalization ? { ...line.personalization, price: amount(line.personalizationMinor) } : undefined,
        })),
        subtotal: amount(snapshot.subtotalMinor), shipping: amount(snapshot.shippingMinor),
        tax: amount(snapshot.taxMinor), total: amount(snapshot.totalMinor),
        currency: snapshot.currency, totalMinor: snapshot.totalMinor, priceSnapshot: snapshot,
      },
    });

    await db.execute(sql`
      INSERT INTO commerce_checkouts (id, owner, order_id, retry_key, request_hash, expires_at)
      VALUES (${quote.id}, ${buyer.owner}, ${order.id}, ${retryKey}, ${requestHash},
        now() + ${reserveMinutes}::integer * interval '1 minute')
    `);
    for (const line of snapshot.lines) {
      if (!line.isBase && line.variantId) {
        await db.execute(sql`
          UPDATE product_variants SET reserved = reserved + ${line.quantity} WHERE id = ${line.variantId}
        `);
        await db.execute(sql`
          INSERT INTO commerce_reserved_variants (checkout_id, variant_id, quantity)
          VALUES (${quote.id}, ${line.variantId}, ${line.quantity})
          ON CONFLICT (checkout_id, variant_id)
          DO UPDATE SET quantity = commerce_reserved_variants.quantity + excluded.quantity
        `);
        continue;
      }
      await db.execute(sql`
        UPDATE products SET commerce_reserved = commerce_reserved + ${line.quantity} WHERE id = ${line.productId}
      `);
      await db.execute(sql`
        INSERT INTO commerce_reserved_products (checkout_id, product_id, quantity)
        VALUES (${quote.id}, ${line.productId}, ${line.quantity})
        ON CONFLICT (checkout_id, product_id)
        DO UPDATE SET quantity = commerce_reserved_products.quantity + excluded.quantity
      `);
    }
    return readCheckout(db, quote.id);
  });
}

export async function applyPayment(
  payload: Payload, payment: PaymentSnapshot, event?: { id: string; type: string; refunded?: number },
) {
  return withCommerceTransaction(payload, async (db) => {
    const checkout = await readCheckout(db, payment.reference, true);
    if (!checkout) throw missingOrder();
    validatePayment(payment, {
      id: checkout.provider_intent_id, reference: checkout.id,
      amount: checkout.snapshot.totalMinor, currency: checkout.snapshot.currency,
    });
    const refunded = event?.refunded ?? 0;
    if (!Number.isInteger(refunded) || refunded < 0 || refunded > payment.amount || (refunded > 0 && payment.state !== "succeeded")) {
      throw new CommerceError(400, "refund_mismatch", "El reembolso no coincide con el pago.");
    }
    if (event) {
      const receipt = await db.execute(sql`
        INSERT INTO commerce_payment_events (id, checkout_id, event_type)
        VALUES (${event.id}, ${checkout.id}, ${event.type}) ON CONFLICT (id) DO NOTHING RETURNING id
      `);
      if (!receipt.rows.length) return checkout;
    }

    const transition = paymentTransition(checkout.payment_status, checkout.reservation_state, payment.state);
    const reservation = transition?.reservation ?? checkout.reservation_state;
    if (checkout.reservation_state === "held" && reservation !== "held") {
      await db.execute(sql`
        SELECT p.id FROM products p WHERE p.id IN (
          SELECT product_id FROM commerce_reserved_products WHERE checkout_id = ${checkout.id}
          UNION
          SELECT v.product_id FROM product_variants v JOIN commerce_reserved_variants r ON r.variant_id = v.id
            WHERE r.checkout_id = ${checkout.id}
        ) ORDER BY p.id FOR UPDATE OF p
      `);
      await db.execute(sql`
        SELECT v.id FROM product_variants v JOIN commerce_reserved_variants r ON r.variant_id = v.id
        WHERE r.checkout_id = ${checkout.id} ORDER BY v.product_id, v.id FOR UPDATE OF v
      `);
      const consume = reservation === "consumed";
      await db.execute(sql`
        UPDATE products p SET commerce_reserved = p.commerce_reserved - r.quantity,
          stock = p.stock - CASE WHEN ${consume} THEN r.quantity ELSE 0 END, updated_at = now()
        FROM commerce_reserved_products r WHERE p.id = r.product_id AND r.checkout_id = ${checkout.id}
      `);
      await db.execute(sql`DELETE FROM commerce_reserved_products WHERE checkout_id = ${checkout.id}`);
      await db.execute(sql`
        UPDATE product_variants v SET reserved = v.reserved - r.quantity,
          stock = v.stock - CASE WHEN ${consume} THEN r.quantity ELSE 0 END, updated_at = now()
        FROM commerce_reserved_variants r WHERE v.id = r.variant_id AND r.checkout_id = ${checkout.id}
      `);
      await db.execute(sql`DELETE FROM commerce_reserved_variants WHERE checkout_id = ${checkout.id}`);
    }
    const refundedMinor = Math.max(refunded, checkout.provider_refunded_minor);
    const status = refundedMinor > 0 ? (refundedMinor === payment.amount ? "refunded" : "partially_refunded")
      : transition?.payment ?? checkout.payment_status;
    await db.execute(sql`
      UPDATE commerce_checkouts SET provider_intent_id = ${payment.id},
        reservation_state = ${reservation}, provider_refunded_minor = ${refundedMinor} WHERE id = ${checkout.id}
    `);
    const review = reservation === "released" && payment.state === "succeeded"
      || reservation === "held" && Date.parse(checkout.expires_at) <= Date.now();
    await db.execute(sql`
      UPDATE orders SET stripe_payment_intent_id = ${payment.id},
        payment_status = ${status}::enum_orders_payment_status, requires_payment_review = ${review}, updated_at = now()
      WHERE id = ${checkout.order_id}
    `);
    if (transition?.payment === "paid") await enqueueTracking(db, checkout.order_id);
    return readCheckout(db, checkout.id);
  });
}

export async function buyerOrder(payload: Payload, buyer: Buyer, reference: string) {
  const found = (await payload.db.drizzle.execute<CheckoutRecord>(sql`
    ${checkoutSelection}
    WHERE c.owner IN (${buyer.owner}, ${buyer.sessionOwner ?? buyer.owner}) AND (c.id::text = ${reference} OR o.order_number = ${reference})
  `)).rows[0];
  if (!found) throw missingOrder();
  return {
    reference: found.id, orderNumber: found.order_number, paymentStatus: found.payment_status,
    status: found.status, requiresPaymentReview: found.requires_payment_review, trackingNumber: found.tracking_number,
    currency: found.snapshot.currency, total: minorToMajor(found.snapshot.totalMinor, found.snapshot.currency),
    createdAt: found.created_at,
    items: found.snapshot.lines.map((line) => ({
      title: line.title, quantity: line.quantity,
      price: minorToMajor(line.priceMinor + line.personalizationMinor, found.snapshot.currency),
    })),
  };
}
