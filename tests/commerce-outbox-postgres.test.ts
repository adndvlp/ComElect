// @vitest-environment node
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { promisify } from "node:util";
import pg from "pg";
import { describe, expect, it, vi } from "vitest";
import { type CommerceEvent, verifyWebhook } from "@/src/integrations/events/contract";
import { deliverCommerceEvents } from "@/src/integrations/events/outbox";

const database = process.env.COMMERCE_TEST_DATABASE;
const run = promisify(execFile);
const secret = "synthetic-signing-key-for-outbox-fixture";

describe.skipIf(!database)("transactional events and an HTTP consumer", () => {
  it("delivers committed changes, retries a lost acknowledgement and drains safely across workers", async () => {
    const connection = new URL(database!);
    if (connection.hostname !== "127.0.0.1" || !/^\/comelect_(ci|f[1-6]\w*)$/.test(connection.pathname)) {
      throw new Error("Outbox verification requires an isolated loopback database.");
    }
    const name = "comelect_outbox_" + randomUUID().replaceAll("-", "");
    const admin = new pg.Client({ connectionString: database });
    connection.pathname = "/" + name;
    const db = new pg.Client({ connectionString: connection.href });
    const accepted = new Map<string, CommerceEvent>();
    const requests: CommerceEvent[] = [];
    let retry: CommerceEvent | undefined;
    const receiver = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString("utf8");
      const event = verifyWebhook(body, new Headers(req.headers as Record<string, string>), secret);
      if (!event || req.method !== "POST" || req.url !== "/receive") {
        res.writeHead(400).end();
        return;
      }
      requests.push(event);
      if (!accepted.has(event.id)) accepted.set(event.id, event);
      if (!retry) {
        retry = event;
        res.writeHead(503).end();
        return;
      }
      res.writeHead(204).end();
    });
    let created = false;
    let payload: Awaited<ReturnType<typeof import("payload").getPayload>> | undefined;
    try {
      await admin.connect();
      await admin.query(`CREATE DATABASE "${name}"`);
      created = true;
      await db.connect();
      const env = {
        DATABASE_URI: connection.href, PAYLOAD_SECRET: "comelect-outbox-test-secret-0000",
        APP_URL: "http://127.0.0.1:3000", PAYMENT_PROVIDER: "none", STORAGE_DRIVER: "local",
        MEDIA_PUBLIC_URL: "", SMTP_URL: "", MAIL_FROM: "", COMMERCE_WEBHOOK_URL: "", COMMERCE_WEBHOOK_SECRET: "",
      };
      for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
      await run(process.execPath, ["scripts/migrate.mjs"], { env: process.env });
      const [{ getPayload }, { default: config }, { applyPayment, reserveCheckout, saveQuote }] = await Promise.all([
        import("payload"), import("@/payload.config"), import("@/src/commerce/store"),
      ]);
      payload = await getPayload({ config });

      await db.query("BEGIN");
      await db.query(`
        INSERT INTO products (title, slug, description, price, stock)
        VALUES ('Rolled back sample', 'rolled-back', '{}'::jsonb, 116, 3)
      `);
      expect((await db.query("SELECT count(*)::int AS n FROM commerce_outbox")).rows[0].n).toBe(2);
      expect((await payload.db.pool.query("SELECT count(*)::int AS n FROM commerce_outbox")).rows[0].n).toBe(0);
      await db.query("ROLLBACK");
      expect((await db.query("SELECT count(*)::int AS n FROM commerce_outbox")).rows[0].n).toBe(0);

      const result = await db.query<{ id: number }>(`
        INSERT INTO products (title, slug, description, price, stock)
        VALUES ('Synthetic product', 'synthetic-product', '{}'::jsonb, 116, 3) RETURNING id
      `);
      const productId = result.rows[0].id;
      const variant = await payload.create({
        collection: "product-variants",
        data: { product: productId, sku: "SYNTHETIC-L", currency: "MXN", priceMinor: 11600, stock: 3,
          options: [{ name: "Size", value: "L" }] },
      });
      await payload.update({
        collection: "product-variants", id: variant.id, data: { options: [{ name: "Size", value: "Large" }] },
      });
      const buyer = { owner: "synthetic-session" };
      const quote = await saveQuote(payload, buyer, [
        { productId, quantity: 1 }, { productId, variantId: variant.id, quantity: 2 },
      ]);
      const checkout = await reserveCheckout(payload, buyer, {
        quoteId: quote.id, email: "guest@example.invalid", firstName: "Ada", lastName: "Prueba", phone: "5555555555",
        address: { street: "Synthetic street", city: "Ciudad", state: "CDMX", zipCode: "06000", country: "MX" },
      }, randomUUID());
      const payment = {
        id: "pi_synthetic", reference: checkout.id, amount: quote.totalMinor, currency: "mxn",
        state: "succeeded" as const, received: quote.totalMinor,
      };
      await applyPayment(payload, payment);
      await applyPayment(payload, payment);
      for (const status of ["processing", "shipped", "delivered"] as const) {
        await payload.update({ collection: "orders", id: checkout.order_id, data: { status } });
      }

      await new Promise<void>((resolve, reject) => {
        receiver.once("error", reject).listen(0, "127.0.0.1", resolve);
      });
      const address = receiver.address();
      if (!address || typeof address === "string") throw new Error("The HTTP receiver did not start.");
      const transport = { endpoint: `http://127.0.0.1:${address.port}/receive`, secret };
      await Promise.all([deliverCommerceEvents(payload, transport), deliverCommerceEvents(payload, transport)]);
      expect(new Set(requests.map(({ id }) => id)).size).toBe(requests.length);
      if (!retry) throw new Error("The consumer did not receive an event to retry.");
      const { rows: [scheduled] } = await db.query(
        "SELECT attempts, next_attempt_at > now() AS scheduled FROM commerce_outbox WHERE id = $1", [retry.id],
      );
      expect(scheduled).toEqual({ attempts: 1, scheduled: true });
      await db.query("UPDATE commerce_outbox SET next_attempt_at = now(), lease = gen_random_uuid() WHERE id = $1", [retry.id]);
      await deliverCommerceEvents(payload, transport);
      expect(requests.filter(({ id }) => id === retry?.id)).toEqual([retry, retry]);
      expect((await db.query("SELECT count(*)::int AS n FROM commerce_outbox")).rows[0].n).toBe(0);
      const events = [...accepted.values()];
      expect(new Set(events.map(({ source }) => source)).size).toBe(1);
      expect(events.filter(({ type }) => type === "commerce.product.updated.v1")).toHaveLength(3);
      const orderEvents = events.filter(({ subject }) => subject === "order:" + checkout.order_id)
        .sort((a, b) => Number(a.sequence) - Number(b.sequence));
      expect(orderEvents.map(({ type }) => type)).toEqual([
        "commerce.order.created.v1", "commerce.order.paid.v1", "commerce.order.fulfilled.v1",
      ]);
      expect(orderEvents[1].data).toEqual({ orderId: checkout.order_id, amountMinor: quote.totalMinor, currency: "MXN" });
      expect(orderEvents[2].data).toEqual({ orderId: checkout.order_id, status: "shipped" });
      const stock = events.filter((event) => event.type === "commerce.stock.changed.v1")
        .sort((a, b) => Number(a.sequence) - Number(b.sequence));
      expect(stock.filter(({ data }) => data.variantId === variant.id).map(({ data }) => [data.onHand, data.available]))
        .toEqual([[3, 3], [3, 1], [1, 1]]);
      expect(stock.filter(({ data }) => data.variantId !== variant.id).map(({ data }) => [data.onHand, data.available]))
        .toEqual([[3, 3], [3, 2], [2, 2]]);
      expect(JSON.stringify(events)).not.toMatch(/guest@example|Synthetic street|pi_synthetic/);

      await db.query("UPDATE products SET stock = stock + 1 WHERE id = $1", [productId]);
      vi.stubEnv("NEXT_RUNTIME", "nodejs");
      vi.stubEnv("COMELECT_BUILD", "0");
      vi.stubEnv("COMMERCE_WEBHOOK_URL", transport.endpoint);
      vi.stubEnv("COMMERCE_WEBHOOK_SECRET", secret);
      const { register } = await import("@/instrumentation");
      await register();
      await vi.waitFor(async () => {
        expect(accepted.size).toBe(events.length + 1);
        expect((await db.query("SELECT count(*)::int AS n FROM commerce_outbox")).rows[0].n).toBe(0);
      });
    } finally {
      if (receiver.listening) await new Promise<void>((resolve) => receiver.close(() => resolve()));
      await payload?.db.pool.end();
      await db.end().catch(() => {});
      if (created) await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
      await admin.end().catch(() => {});
      vi.unstubAllEnvs();
    }
  }, 60_000);
});
