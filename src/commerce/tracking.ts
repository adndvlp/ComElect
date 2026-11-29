import { randomUUID } from "node:crypto";
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { z } from "zod";
import { withCommerceTransaction } from "./database";
import { CommerceError } from "./http";
import { makeTrackingToken, trackingDigest } from "./tracking-token";

type Database = Pick<PostgresAdapter["drizzle"], "execute">;
export const trackingInput = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) });
export const resendInput = z.object({
  orderNumber: z.string().trim().min(1).max(80).toUpperCase(),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
});
export type SendTracking = (to: string, subject: string, text: string) => Promise<void>;

export async function enqueueTracking(db: Database, orderId: number) {
  await db.execute(sql`
    INSERT INTO guest_tracking_mail (order_id)
    SELECT id FROM orders WHERE id = ${orderId} AND customer_id IS NULL AND guest_email IS NOT NULL
    ON CONFLICT (order_id) DO NOTHING
  `);
}

export async function requestTracking(payload: Payload, { orderNumber, email }: z.infer<typeof resendInput>) {
  await payload.db.drizzle.execute(sql`
    INSERT INTO guest_tracking_mail (order_id)
    SELECT id FROM orders WHERE order_number = ${orderNumber} AND lower(guest_email) = ${email}
      AND customer_id IS NULL AND payment_status IN ('paid','partially_refunded','refunded')
    ON CONFLICT (order_id) DO UPDATE
      SET requested_at = now(), next_attempt_at = now(), attempts = 0, sent_at = NULL, lease = NULL
      WHERE guest_tracking_mail.requested_at <= now() - interval '5 minutes'
        AND (guest_tracking_mail.lease IS NULL OR guest_tracking_mail.next_attempt_at <= now())
  `);
}

export async function findTrackedOrder(payload: Payload, token: string) {
  const result = await payload.db.drizzle.execute<{
    orderNumber: string; status: string; paymentStatus: string; trackingNumber: string | null;
  }>(sql`
    SELECT o.order_number AS "orderNumber", o.status, o.payment_status AS "paymentStatus",
      o.tracking_number AS "trackingNumber"
    FROM guest_tracking_tokens t JOIN orders o ON o.id = t.order_id
    WHERE t.digest = ${trackingDigest(token)} AND t.revoked_at IS NULL AND t.expires_at > now()
      AND o.customer_id IS NULL AND o.payment_status IN ('paid','partially_refunded','refunded')
  `);
  if (!result.rows[0]) throw new CommerceError(404, "tracking_link_invalid", "El enlace venció o ya no está disponible.");
  return result.rows[0];
}

export async function deliverTracking(payload: Payload, send: SendTracking, appOrigin: string) {
  const lease = randomUUID();
  const claimed = await payload.db.drizzle.execute<{ order_id: number; attempts: number }>(sql`
    WITH due AS (
      SELECT order_id FROM guest_tracking_mail WHERE sent_at IS NULL AND next_attempt_at <= now()
      ORDER BY next_attempt_at LIMIT 12 FOR UPDATE SKIP LOCKED
    )
    UPDATE guest_tracking_mail m SET lease = ${lease}, attempts = m.attempts + 1, next_attempt_at = now() + interval '2 minutes'
      FROM due WHERE due.order_id = m.order_id RETURNING m.order_id, m.attempts
  `);
  await Promise.all(claimed.rows.map(async ({ order_id: orderId, attempts }) => {
    const token = makeTrackingToken();
    const digest = trackingDigest(token);
    try {
      const details = await withCommerceTransaction(payload, async (db) => {
        const result = await db.execute<{ guest_email: string; order_number: string; locale: string | null }>(sql`
          SELECT o.guest_email, o.order_number, (SELECT region_locale FROM site_settings ORDER BY id LIMIT 1) AS locale
          FROM guest_tracking_mail m JOIN orders o ON o.id = m.order_id
          WHERE m.order_id = ${orderId} AND m.lease = ${lease} FOR UPDATE OF m
        `);
        if (!result.rows[0]) return;
        await db.execute(sql`
          INSERT INTO guest_tracking_tokens (order_id, digest, expires_at)
          VALUES (${orderId}, ${digest}, now() + interval '7 days')
        `);
        return result.rows[0];
      });
      if (!details) return;
      const url = new URL("/rastrear-pedido", appOrigin);
      url.hash = new URLSearchParams({ token }).toString();
      const english = details.locale === "en-US";
      await send(details.guest_email, english ? "Track your order" : "Rastrea tu pedido",
        `${english ? "Order" : "Pedido"} ${details.order_number}\n${url.href}\n`);
      await withCommerceTransaction(payload, async (db) => {
        const completed = await db.execute(sql`
          UPDATE guest_tracking_mail SET sent_at = now(), lease = NULL WHERE order_id = ${orderId} AND lease = ${lease}
          RETURNING order_id
        `);
        if (completed.rows.length) await db.execute(sql`
          UPDATE guest_tracking_tokens SET revoked_at = now()
          WHERE order_id = ${orderId} AND digest <> ${digest} AND revoked_at IS NULL
        `);
      });
    } catch {
      const delay = Math.min(60, 2 ** Math.min(attempts, 6));
      await payload.db.drizzle.execute(sql`
        UPDATE guest_tracking_mail SET next_attempt_at = now() + ${delay} * interval '1 minute', lease = NULL
        WHERE order_id = ${orderId} AND lease = ${lease}
      `);
      console.error("Guest tracking email will retry");
    }
  }));
}
