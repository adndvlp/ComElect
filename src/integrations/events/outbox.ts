import { randomUUID } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import type { CommerceWebhookConfig } from "@/src/config/runtime";
import { type CommerceEvent, webhookHeaders } from "./contract";

type PendingDelivery = {
  sequence: string;
  id: string;
  event_type: CommerceEvent["type"];
  subject: string;
  data: CommerceEvent["data"];
  occurred_at: string;
  source: string;
  attempts: number;
};

async function sendEvent(event: PendingDelivery, { endpoint, secret }: CommerceWebhookConfig) {
  const body = JSON.stringify({
    id: event.id, type: event.event_type, source: event.source, subject: event.subject,
    sequence: event.sequence, occurredAt: new Date(event.occurred_at).toISOString(), data: event.data,
  });
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...webhookHeaders(body, secret) },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.body) void response.body.cancel().catch(() => {});
    return response.ok;
  } catch {
    return false;
  }
}

export async function deliverCommerceEvents(payload: Payload, webhook: CommerceWebhookConfig) {
  const db = payload.db.drizzle;
  const lease = randomUUID();
  const { rows } = await db.execute<PendingDelivery>(sql`
    WITH pending AS (
      SELECT sequence FROM commerce_outbox
      WHERE next_attempt_at <= now()
      ORDER BY next_attempt_at, sequence LIMIT 10 FOR UPDATE SKIP LOCKED
    )
    UPDATE commerce_outbox o
    SET lease = ${lease}, next_attempt_at = now() + interval '60 seconds', attempts = attempts + 1
    FROM pending, commerce_event_source s WHERE o.sequence = pending.sequence
    RETURNING o.sequence::text, o.id, o.event_type, o.subject, o.data, o.occurred_at, s.id AS source, o.attempts
  `);

  const results = await Promise.allSettled(rows.map(async (event) => {
    if (await sendEvent(event, webhook)) {
      await db.execute(sql`DELETE FROM commerce_outbox WHERE sequence = ${event.sequence} AND lease = ${lease}`);
      return true;
    }
    const delay = 2 ** Math.min(event.attempts - 1, 6) * 60;
    await db.execute(sql`
      UPDATE commerce_outbox SET next_attempt_at = now() + ${Math.min(delay, 3600)}::integer * interval '1 second', lease = NULL
      WHERE sequence = ${event.sequence} AND lease = ${lease}
    `);
    return false;
  }));
  if (results.some((result) => result.status === "fulfilled" && !result.value)) {
    payload.logger.warn("A commerce webhook delivery will retry");
  }
  const failed = results.find((result) => result.status === "rejected");
  if (failed) {
    throw new Error("Commerce deliveries will retry after their leases expire.", { cause: failed.reason });
  }
}
