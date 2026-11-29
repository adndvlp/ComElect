import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const eventEnvelope = z.object({
  id: z.uuid(),
  source: z.uuid(),
  sequence: z.string().regex(/^[1-9]\d*$/),
  occurredAt: z.iso.datetime(),
});

const id = z.number().int().positive();
const orderAmount = z.strictObject({
  orderId: id,
  amountMinor: z.number().int().nonnegative().nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/).nullable(),
});
const orderEvent = eventEnvelope.extend({ subject: z.string().regex(/^order:[1-9]\d*$/) });

export const commerceEvent = z.discriminatedUnion("type", [
  orderEvent.extend({ type: z.literal("commerce.order.created.v1"), data: orderAmount }),
  orderEvent.extend({ type: z.literal("commerce.order.paid.v1"), data: orderAmount }),
  orderEvent.extend({
    type: z.literal("commerce.order.fulfilled.v1"),
    data: z.strictObject({ orderId: id, status: z.enum(["shipped", "delivered"]) }),
  }),
  eventEnvelope.extend({
    type: z.literal("commerce.product.updated.v1"),
    subject: z.string().regex(/^product:[1-9]\d*$/),
    data: z.strictObject({ productId: id }),
  }),
  eventEnvelope.extend({
    type: z.literal("commerce.stock.changed.v1"),
    subject: z.string().regex(/^variant:[1-9]\d*$/),
    data: z.strictObject({
      productId: id, variantId: id, onHand: z.number().int().nonnegative(), available: z.number().int().nonnegative(),
    }),
  }),
]);

export type CommerceEvent = z.infer<typeof commerceEvent>;

const timestampHeader = "Comelect-Webhook-Timestamp";
const signatureHeader = "Comelect-Webhook-Signature";

function digest(body: string, timestamp: string, secret: string) {
  return createHmac("sha256", secret).update(timestamp + ".").update(body).digest();
}

export function webhookHeaders(body: string, secret: string, now = Math.floor(Date.now() / 1000)) {
  const timestamp = String(now);
  return {
    [timestampHeader]: timestamp,
    [signatureHeader]: "v1=" + digest(body, timestamp, secret).toString("hex"),
  };
}

export function verifyWebhook(body: string, headers: Headers, secret: string, now = Math.floor(Date.now() / 1000)) {
  const timestamp = headers.get(timestampHeader) ?? "";
  const signature = /^v1=([a-f\d]{64})$/.exec(headers.get(signatureHeader) ?? "");
  if (!/^\d{1,12}$/.test(timestamp) || Math.abs(now - Number(timestamp)) > 300 || !signature) return null;
  if (!timingSafeEqual(digest(body, timestamp, secret), Buffer.from(signature[1], "hex"))) return null;

  try {
    const parsed = commerceEvent.safeParse(JSON.parse(body));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
