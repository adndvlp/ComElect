// @vitest-environment node
import { randomUUID } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import type { StripeProvider } from "../src/commerce/stripe";
import { smtpFixture, tokenFromMessage } from "./smtp-fixture";

let provider: StripeProvider;
vi.mock("../src/commerce/stripe", async (importOriginal) => {
  const stripe = await importOriginal<typeof import("../src/commerce/stripe")>();
  return { ...stripe, stripeProvider: () => provider };
});

const db = process.env.COMMERCE_TEST_DATABASE;
const origin = "http://localhost:3000";
const api = "/api/v1/commerce";
const address = { street: "Calle de prueba 123", city: "Ciudad de México", state: "CDMX", zipCode: "06000", country: "MX" };
const guest = { email: "guest@example.invalid", firstName: "Ada", lastName: "Prueba", phone: "5555555555", address };

function request(path: string, body?: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(origin + path, body === undefined ? { headers } : {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
  });
}
function cookie(res: Response) {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

describe.skipIf(!db)("checkout with migrated PostgreSQL and Stripe test doubles", () => {
  it("checks ownership, validates webhooks, and settles one stock reservation exactly once", async () => {
    const url = new URL(db!);
    if (url.hostname !== "127.0.0.1" || !/^\/comelect_(ci|f[1-3]\w*)$/.test(url.pathname)) {
      throw new Error("This suite requires a designated local test database.");
    }
    vi.stubEnv("DATABASE_URI", db);
    vi.stubEnv("PAYLOAD_SECRET", "comelect-ci-only-fixture-secret-0000");
    vi.stubEnv("PAYMENT_PROVIDER", "stripe");
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_comelect_ci_fixture");
    vi.stubEnv("STRIPE_PUBLISHABLE_KEY", "pk_test_comelect_ci_fixture");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_comelect_ci_fixture");
    vi.stubEnv("SMTP_URL", "smtp://127.0.0.1:2525");
    vi.stubEnv("MAIL_FROM", "test@example.invalid");
    const [{ getPayload, handleEndpoints }, { default: config }, stripeModule, quote, checkout, orders, webhook, legacy, reconcile,
      registration, login, { proxy }, graphql, payloadRoutes] = await Promise.all([
      import("payload"), import("../payload.config"), vi.importActual<typeof import("../src/commerce/stripe")>("../src/commerce/stripe"),
      import("../app/(frontend)/api/v1/commerce/checkout/quote/route"),
      import("../app/(frontend)/api/v1/commerce/checkout/route"),
      import("../app/(frontend)/api/v1/commerce/orders/[id]/route"),
      import("../app/(frontend)/api/v1/commerce/webhooks/stripe/route"),
      import("../app/(frontend)/api/orders/create/route"),
      import("../src/commerce/checkout"),
      import("../app/(frontend)/api/users/create/route"),
      import("../app/(frontend)/api/users/login/route"),
      import("../proxy"),
      import("../app/(payload)/api/graphql/route"),
      import("../app/(payload)/api/[...slug]/route"),
    ]);
    const payload = await getPayload({ config });
    try {
      const code = randomUUID() + randomUUID();
      vi.stubEnv("BOOTSTRAP_CODE", code);
      vi.stubEnv("BOOTSTRAP_EXPIRES_AT", new Date(Date.now() + 60_000).toISOString());
      const adminInput = {
        email: randomUUID() + "@example.invalid", password: "synthetic-admin-pass",
        firstName: "Admin", lastName: "Prueba", setupCode: code,
      };
      const fixtureRoot = { collection: "users" as const, where: { role: { equals: "admin" } } };
      const direct = (path: string, method: string, body: unknown, session?: string) =>
        handleEndpoints({ config, request: new Request(origin + "/api/" + path, {
          method, body: JSON.stringify(body),
          headers: { "Content-Type": "application/json", ...(session ? { Cookie: session } : {}) },
        }), path: "/api/" + path });
      expect((await direct("orders", "POST", { paymentStatus: "paid" })).status).toBe(403);
      expect(proxy(request("/api/users/create", adminInput, { Origin: "https://other.example.invalid" })).status).toBe(403);
      if (!(await payload.count(fixtureRoot)).totalDocs) {
        expect((await registration.POST(request("/api/users/create", adminInput))).status).toBe(503);
        expect((await direct("users/first-register", "POST", { ...adminInput, setupCode: "wrong" })).status).toBe(403);
        const setup = () => payloadRoutes.POST(request("/api/users/first-register", {
          ...adminInput, email: randomUUID() + "@example.invalid", role: "customer",
        }), { params: Promise.resolve({ slug: ["users", "first-register"] }) });
        const installs = await Promise.all([setup(), setup()]);
        const successful = installs.filter((response) => response.ok);
        expect(successful).toHaveLength(1);
        expect(cookie(successful[0])).toMatch(/^payload-token=ey/);
        expect(await successful[0].json()).not.toHaveProperty("token");
        expect((await payload.count(fixtureRoot)).totalDocs).toBe(1);
      }
      const account = { ...adminInput, email: randomUUID() + "@example.invalid",
        role: "admin", stripeCustomerId: "cus_untrusted" };
      const registered = await registration.POST(request("/api/users/create", account));
      expect(registered.status).toBe(201);
      const credentials = { email: account.email, password: account.password };
      const authenticated = await login.POST(request("/api/users/login", credentials));
      expect(authenticated.status).toBe(200);
      const { user } = await authenticated.json();
      expect(user.role).toBe("customer");
      expect((await direct("users", "POST", account, cookie(authenticated))).status).toBe(403);
      expect((await direct("globals/site-settings", "POST", { commerce: { reservationMinutes: 1 } }, cookie(authenticated))).status).toBe(403);
      await direct("users/" + user.id, "PATCH", { role: "admin", stripeCustomerId: "cus_untrusted" }, cookie(authenticated));
      const savedUser = await payload.findByID({ collection: "users", id: user.id });
      expect(savedUser.role).toBe("customer");
      expect(savedUser.stripeCustomerId).toBeNull();
      const blockedGraphql = await graphql.POST(request("/api/graphql", {
        query: `mutation { createUser(data: {
          email: "graphql@example.invalid", firstName: "Api", lastName: "Prueba", password: "synthetic-pass", role: admin
        }) { id } }`,
      }, { Cookie: cookie(authenticated) }));
      const graphqlResult = await blockedGraphql.json();
      expect(graphqlResult.data?.createUser).toBeFalsy();
      expect(graphqlResult.errors?.[0]?.message).toMatch(/permiso|allowed/i);

      provider = stripeModule.stripeProvider();
      const intents = new Map<string, Stripe.PaymentIntent>();
      let loseNextCreateResponse = false;
      const create = vi.spyOn(provider.client.paymentIntents, "create").mockImplementation(async (params, options) => {
        const reference = params?.metadata?.checkout_reference as string;
        const id = "pi_" + reference;
        expect(options?.idempotencyKey).toBe("comelect:create:" + reference);
        if (!intents.has(id)) intents.set(id, {
          id, object: "payment_intent", metadata: { checkout_reference: reference }, amount: params?.amount,
          currency: params?.currency, amount_received: 0, status: "requires_payment_method", client_secret: "fixture_secret",
        } as unknown as Stripe.PaymentIntent);
        if (loseNextCreateResponse) {
          loseNextCreateResponse = false;
          throw new Error("Synthetic connection reset after Stripe stored the payment.");
        }
        return intents.get(id)! as Stripe.Response<Stripe.PaymentIntent>;
      });
      vi.spyOn(provider.client.paymentIntents, "retrieve").mockImplementation(async (id) =>
        intents.get(id)! as Stripe.Response<Stripe.PaymentIntent>);
      vi.spyOn(provider.client.paymentIntents, "cancel").mockImplementation(async (id) => {
        const canceled = { ...intents.get(id)!, status: "canceled" } as Stripe.Response<Stripe.PaymentIntent>;
        intents.set(id, canceled);
        return canceled;
      });
      const addProduct = async () => (await payload.db.drizzle.execute<{ id: number }>(sql`
        INSERT INTO products (title, slug, description, price, stock, is_active)
        VALUES ('Synthetic jersey', ${randomUUID()}, '{}'::jsonb, 116, 1, true) RETURNING id
      `)).rows[0].id;
      const stock = async (id: number) => (await payload.db.drizzle.execute(sql`
        SELECT stock::int, commerce_reserved FROM products WHERE id = ${id}
      `)).rows[0];
      const quoteFor = async (id: number) => {
        const response = await quote.POST(request(api + "/checkout/quote", { items: [{ productId: id, quantity: 1, price: 1 }] }));
        const data = await response.json();
        expect(response.status, JSON.stringify(data)).toBe(200);
        expect(cookie(response)).toMatch(/^comelect-checkout=/);
        expect(response.headers.get("set-cookie")).toContain("HttpOnly");
        expect(data).toMatchObject({ subtotalMinor: 11600, shippingMinor: 15000, totalMinor: 26600, currency: "MXN", taxMinor: 3669 });
        return { session: cookie(response), quoteId: data.id as string, key: randomUUID() };
      };
      const start = ({ session, quoteId, key }: Awaited<ReturnType<typeof quoteFor>>) =>
        checkout.POST(request(api + "/checkout", { quoteId, ...guest }, { Cookie: session, "Idempotency-Key": key }));
      const status = (id: string, session: string) =>
        orders.GET(request(api + "/orders/" + id, undefined, { Cookie: session }), { params: Promise.resolve({ id }) });

      const product = await addProduct();
      const one = await quoteFor(product);
      const two = await quoteFor(product);
      const contested = await Promise.all([start(one), start(two)]);
      expect(contested.map((res) => res.status).sort()).toEqual([200, 409]);
      const winner = contested[0].ok ? one : two;
      const other = winner === one ? two : one;
      const payment = await contested.find((res) => res.ok)!.json();
      expect(payment).toMatchObject({ reference: winner.quoteId, publishableKey: provider.publishableKey, clientSecret: "fixture_secret" });
      expect(create).toHaveBeenCalledTimes(1);
      expect(await stock(product)).toEqual({ stock: 1, commerce_reserved: 1 });
      expect((await start(winner)).status).toBe(200);
      expect(create).toHaveBeenCalledTimes(1);
      expect((await status(payment.reference, other.session)).status).toBe(404);
      expect(await (await status(payment.reference, winner.session)).json()).toMatchObject({ paymentStatus: "pending" });
      expect(legacy.POST().status).toBe(410);

      const existing = intents.get("pi_" + payment.reference)!;
      const succeeded: Stripe.PaymentIntent = { ...existing, amount_received: existing.amount, status: "succeeded" };
      const deliver = (object: Stripe.PaymentIntent | Partial<Stripe.Charge>, type: string, id: string, valid = true, live = false) => {
        const body = JSON.stringify({ id, object: "event", type, livemode: live, data: { object } });
        const signature = provider.client.webhooks.generateTestHeaderString({
          payload: body, secret: valid ? provider.webhookSecret : "whsec_unrelated_fixture",
        });
        return webhook.POST(new Request(origin + api + "/webhooks/stripe", { method: "POST", body, headers: { "stripe-signature": signature } }));
      };
      expect((await deliver(succeeded, "payment_intent.succeeded", "evt_forged", false)).status).toBe(400);
      expect((await deliver(succeeded, "payment_intent.succeeded", "evt_live", true, true)).status).toBe(400);
      expect((await deliver({ ...succeeded, amount: 1 }, "payment_intent.succeeded", "evt_wrong")).status).toBe(400);
      expect((await deliver({ ...succeeded, currency: "usd" }, "payment_intent.succeeded", "evt_wrong_currency")).status).toBe(400);
      expect(await stock(product)).toEqual({ stock: 1, commerce_reserved: 1 });
      const verified = () => deliver(succeeded, "payment_intent.succeeded", "evt_" + payment.reference);
      expect((await Promise.all([verified(), verified()])).map((res) => res.status)).toEqual([200, 200]);
      expect((await deliver(existing, "payment_intent.payment_failed", "evt_late_" + payment.reference)).status).toBe(200);
      expect(await stock(product)).toEqual({ stock: 0, commerce_reserved: 0 });
      expect(await (await status(payment.reference, winner.session)).json()).toMatchObject({ paymentStatus: "paid", total: 266 });

      intents.set(succeeded.id, succeeded);
      const refund = {
        object: "charge", paid: true, payment_intent: succeeded.id,
        currency: succeeded.currency, amount: succeeded.amount,
      } as const;
      const deliverRefund = (refunded: number, event: string) =>
        deliver({ ...refund, amount_refunded: refunded }, "charge.refunded", event + payment.reference);
      expect((await deliverRefund(100, "evt_partial_")).status).toBe(200);
      expect(await (await status(payment.reference, winner.session)).json()).toMatchObject({ paymentStatus: "partially_refunded" });
      expect((await deliverRefund(succeeded.amount, "evt_full_")).status).toBe(200);
      expect((await deliverRefund(succeeded.amount, "evt_full_")).status).toBe(200);
      expect((await deliverRefund(100, "evt_delayed_partial_")).status).toBe(200);
      expect(await (await status(payment.reference, winner.session)).json()).toMatchObject({ paymentStatus: "refunded" });
      expect(await stock(product)).toEqual({ stock: 0, commerce_reserved: 0 });

      const retryProduct = await addProduct();
      const retry = await quoteFor(retryProduct);
      loseNextCreateResponse = true;
      const lostResponse = await start(retry);
      expect(lostResponse.status).toBe(503);
      expect(await lostResponse.json()).toMatchObject({ code: "payment_unavailable" });
      expect(await stock(retryProduct)).toEqual({ stock: 1, commerce_reserved: 1 });
      expect((await start(retry)).status).toBe(200);
      const retryIntent = intents.get("pi_" + retry.quoteId)!;
      intents.set(retryIntent.id, { ...retryIntent, status: "requires_action" });
      expect(await (await start(retry)).json()).toMatchObject({ reference: retry.quoteId, clientSecret: "fixture_secret" });
      await payload.db.drizzle.execute(sql`
        UPDATE commerce_checkouts SET expires_at = now(), next_check_at = now() WHERE id = ${retry.quoteId}
      `);
      const approval = { ...retryIntent, status: "succeeded" as const, amount_received: retryIntent.amount };
      intents.set(approval.id, approval);
      await Promise.all([
        reconcile.reconcileCheckouts(payload, provider),
        deliver(approval, "payment_intent.succeeded", "evt_expiry_" + retry.quoteId),
      ]);
      expect(await (await status(retry.quoteId, retry.session)).json()).toMatchObject({
        paymentStatus: "paid", requiresPaymentReview: false,
      });
      expect(await stock(retryProduct)).toEqual({ stock: 0, commerce_reserved: 0 });

      const last = await addProduct();
      const pending = await quoteFor(last);
      expect((await start(pending)).status).toBe(200);
      const pendingId = "pi_" + pending.quoteId;
      intents.set(pendingId, { ...intents.get(pendingId)!, status: "processing" });
      const expire = () => payload.db.drizzle.execute(sql`
        UPDATE commerce_checkouts SET expires_at = now() - interval '1 minute', next_check_at = now()
        WHERE id = ${pending.quoteId}
      `);
      await expire();
      await reconcile.reconcileCheckouts(payload, provider);
      expect(await (await status(pending.quoteId, pending.session)).json()).toMatchObject({
        paymentStatus: "processing", requiresPaymentReview: true,
      });
      expect(await stock(last)).toEqual({ stock: 1, commerce_reserved: 1 });
      intents.set(pendingId, { ...intents.get(pendingId)!, status: "requires_payment_method" });
      await expire();
      await reconcile.reconcileCheckouts(payload, provider);
      expect(await (await status(pending.quoteId, pending.session)).json()).toMatchObject({
        paymentStatus: "canceled", requiresPaymentReview: false,
      });
      expect(await stock(last)).toEqual({ stock: 1, commerce_reserved: 0 });

      const [{ mailTransport }, tracking, { trackingDigest }, trackRoute, resendRoute, productsRoute] = await Promise.all([
        import("../src/commerce/mail"), import("../src/commerce/tracking"), import("../src/commerce/tracking-token"),
        import("../app/(frontend)/api/v1/commerce/orders/track/route"),
        import("../app/(frontend)/api/v1/commerce/orders/track/resend/route"),
        import("../app/(frontend)/api/v1/commerce/products/[slug]/route"),
      ]);
      const variantProduct = await addProduct();
      const sku = randomUUID();
      const variant = await payload.create({ collection: "product-variants", depth: 0, data: {
        product: variantProduct, sku, priceMinor: 15900, currency: "MXN", stock: 1, options: [{ name: "Color", value: "Pino" }],
      } });
      await expect(payload.create({ collection: "product-variants", depth: 0, data: {
        product: variantProduct, sku: randomUUID(), priceMinor: 15900, currency: "MXN", stock: 1, options: [{ name: "color", value: "pino" }],
      } })).rejects.toThrow();
      const productDoc = await payload.findByID({ collection: "products", id: variantProduct, depth: 0 });
      const catalogResponse = await productsRoute.GET(request(api + "/products/" + productDoc.slug), {
        params: Promise.resolve({ slug: productDoc.slug }),
      });
      expect(await catalogResponse.json()).toMatchObject({
        variants: expect.arrayContaining([expect.objectContaining({ id: variant.id, priceMinor: 15900, available: 1 })]),
      });
      const quoteVariant = await quote.POST(request(api + "/checkout/quote", {
        items: [{ productId: variantProduct, variantId: variant.id, quantity: 1 }],
      }));
      expect(quoteVariant.status).toBe(200);
      const variantQuote = await quoteVariant.json();
      expect(variantQuote.totalMinor).toBe(30900);
      const variantBuyer = { session: cookie(quoteVariant), quoteId: variantQuote.id, key: randomUUID() };
      expect((await start(variantBuyer)).status).toBe(200);
      expect(await stock(variantProduct)).toEqual({ stock: 1, commerce_reserved: 0 });
      const variantStock = async () => (await payload.db.drizzle.execute(sql`
        SELECT stock::int, reserved FROM product_variants WHERE id = ${variant.id}
      `)).rows[0];
      expect(await variantStock()).toEqual({ stock: 1, reserved: 1 });
      const variantIntent = intents.get("pi_" + variantQuote.id)!;
      expect((await deliver({ ...variantIntent, amount_received: variantIntent.amount, status: "succeeded" },
        "payment_intent.succeeded", "evt_" + variantQuote.id)).status).toBe(200);
      expect(await variantStock()).toEqual({ stock: 0, reserved: 0 });
      const variantOrder = await (await status(variantQuote.id, variantBuyer.session)).json();

      const smtp = await smtpFixture();
      try {
        vi.stubEnv("SMTP_URL", smtp.url);
        const transport = mailTransport()!;
        const orderMessages = () => smtp.messages.filter((message) => message.includes(variantOrder.orderNumber));
        const track = (token: string) => trackRoute.POST(request(api + "/orders/track", { token }));
        const resend = (email: string) => resendRoute.POST(request(api + "/orders/track/resend", {
          orderNumber: variantOrder.orderNumber, email,
        }));
        await tracking.deliverTracking(payload, transport.send, origin);
        expect(orderMessages()).toHaveLength(1);
        const firstToken = tokenFromMessage(orderMessages()[0]);
        const publicOrder = await (await track(firstToken)).json();
        expect(publicOrder).toEqual({ orderNumber: variantOrder.orderNumber, paymentStatus: "paid", status: "pending", trackingNumber: null });
        const stored = await payload.db.drizzle.execute(sql`
          SELECT digest FROM guest_tracking_tokens WHERE digest = ${trackingDigest(firstToken)}
        `);
        expect(stored.rows).toHaveLength(1);
        expect((await resend("wrong@example.invalid")).status).toBe(202);
        expect((await resend(guest.email)).status).toBe(202);
        await tracking.deliverTracking(payload, transport.send, origin);
        expect(orderMessages()).toHaveLength(1);

        await payload.db.drizzle.execute(sql`
          UPDATE guest_tracking_mail SET requested_at = now() - interval '6 minutes'
          WHERE order_id = (SELECT id FROM orders WHERE order_number = ${variantOrder.orderNumber})
        `);
        expect((await resend(guest.email)).status).toBe(202);
        smtp.rejectMessages(true);
        await tracking.deliverTracking(payload, transport.send, origin);
        expect((await track(firstToken)).status).toBe(200);
        smtp.rejectMessages(false);
        await payload.db.drizzle.execute(sql`
          UPDATE guest_tracking_mail SET next_attempt_at = now()
          WHERE order_id = (SELECT id FROM orders WHERE order_number = ${variantOrder.orderNumber})
        `);
        await tracking.deliverTracking(payload, transport.send, origin);
        expect(orderMessages()).toHaveLength(2);
        const newToken = tokenFromMessage(orderMessages()[1]);
        expect((await track(firstToken)).status).toBe(404);
        expect((await track(newToken)).status).toBe(200);
        await payload.db.drizzle.execute(sql`UPDATE guest_tracking_tokens SET expires_at = now() WHERE digest = ${trackingDigest(newToken)}`);
        expect((await track(newToken)).status).toBe(404);
      } finally {
        await smtp.stop();
      }
    } finally {
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
      await payload.destroy();
    }
  }, 60_000);
});
