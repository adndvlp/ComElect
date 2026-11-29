// @vitest-environment node
import { randomUUID } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import Stripe from "stripe";

const enabled = process.env.STRIPE_SANDBOX_SMOKE === "1";
const origin = "http://localhost:3000";
const api = "/api/v1/commerce";

describe.skipIf(!enabled)("checkout with Stripe sandbox", () => {
  it("charges one synthetic order, reconciles a missed webhook, and frees a canceled reservation", async () => {
    const uri = new URL(process.env.COMMERCE_TEST_DATABASE ?? "");
    if (uri.hostname !== "127.0.0.1" || !/^\/comelect_f[1-3]\w*$/.test(uri.pathname)) {
      throw new Error("The smoke test requires a dedicated local database.");
    }
    if (!process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) {
      throw new Error("The smoke test requires a Stripe test key.");
    }
    vi.stubEnv("DATABASE_URI", uri.href);
    vi.stubEnv("PAYLOAD_SECRET", "comelect-ci-only-fixture-secret-0000");
    vi.stubEnv("PAYMENT_PROVIDER", "stripe");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_" + randomUUID());
    vi.stubEnv("SMTP_URL", "smtp://127.0.0.1:2525");
    vi.stubEnv("MAIL_FROM", "test@example.invalid");
    const [{ getPayload }, { default: config }, { stripeProvider }, { readCheckout }, { reconcileCheckouts }, quote, checkout] =
      await Promise.all([
        import("payload"), import("../payload.config"), import("../src/commerce/stripe"), import("../src/commerce/store"),
        import("../src/commerce/checkout"), import("../app/(frontend)/api/v1/commerce/checkout/quote/route"),
        import("../app/(frontend)/api/v1/commerce/checkout/route"),
      ]);
    const payload = await getPayload({ config });
    try {
      const provider = stripeProvider();
      expect(provider.live).toBe(false);
      const post = (path: string, body: unknown, headers: Record<string, string> = {}) => new NextRequest(origin + api + path, {
        method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
      });
      const begin = async () => {
        const { rows: [{ id: productId }] } = await payload.db.drizzle.execute<{ id: number }>(sql`
          INSERT INTO products (title, slug, description, price, stock, is_active)
          VALUES ('Stripe sandbox fixture', ${randomUUID()}, '{}'::jsonb, 116, 1, true) RETURNING id
        `);
        const response = await quote.POST(post("/checkout/quote", { items: [{ productId, quantity: 1 }] }));
        expect(response.status).toBe(200);
        const { id: quoteId, totalMinor } = await response.json();
        const session = response.headers.get("set-cookie")!.split(";")[0];
        const retryKey = randomUUID();
        const submit = () => checkout.POST(post("/checkout", {
          quoteId, email: "sandbox@example.invalid", firstName: "Ana", lastName: "Prueba", phone: "5555555555",
          address: { street: "Calle sintética 123", zipCode: "06000", city: "Ciudad de México", state: "CDMX", country: "MX" },
        }, { Cookie: session, "Idempotency-Key": retryKey }));
        expect((await submit()).status).toBe(200);
        const saved = await readCheckout(payload.db.drizzle, quoteId);
        expect((await submit()).status).toBe(200);
        const retry = await readCheckout(payload.db.drizzle, quoteId);
        expect(Boolean(saved.provider_intent_id && saved.provider_intent_id === retry.provider_intent_id)).toBe(true);
        return { productId, totalMinor, quoteId, intentId: saved.provider_intent_id! };
      };
      const expire = async (id: string) => {
        await payload.db.drizzle.execute(sql`
          UPDATE commerce_checkouts SET expires_at = now() - interval '1 minute', next_check_at = now() WHERE id = ${id}
        `);
        await reconcileCheckouts(payload, provider);
      };
      const inventory = async (id: number) => (await payload.db.drizzle.execute(sql`
        SELECT stock::integer, commerce_reserved FROM products WHERE id = ${id}
      `)).rows[0];

      const paid = await begin();
      const intent = await provider.client.paymentIntents.confirm(paid.intentId, { payment_method: "pm_card_visa" }, {
        idempotencyKey: "comelect:sandbox:confirm:" + paid.quoteId,
      });
      expect(intent.livemode).toBe(false);
      expect(intent.currency).toBe("mxn");
      expect(intent.amount_received).toBe(paid.totalMinor);
      expect(intent.status).toBe("succeeded");
      await expire(paid.quoteId);
      expect((await readCheckout(payload.db.drizzle, paid.quoteId)).payment_status).toBe("paid");
      expect(await inventory(paid.productId)).toEqual({ stock: 0, commerce_reserved: 0 });

      const abandoned = await begin();
      await expire(abandoned.quoteId);
      expect((await provider.client.paymentIntents.retrieve(abandoned.intentId)).status).toBe("canceled");
      expect((await readCheckout(payload.db.drizzle, abandoned.quoteId)).payment_status).toBe("canceled");
      expect(await inventory(abandoned.productId)).toEqual({ stock: 1, commerce_reserved: 0 });
    } catch (error) {
      if (error instanceof Stripe.errors.StripeError) {
        throw new Error(`Stripe sandbox returned ${error.type} (${error.code ?? error.statusCode ?? "unknown"}).`);
      }
      throw error;
    } finally {
      await payload.destroy();
      vi.unstubAllEnvs();
    }
  }, 60_000);
});
