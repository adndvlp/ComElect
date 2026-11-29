import { createHmac } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { shopBackendPort } from "./network.js";

const key = "sk_test_comelect_fixture";
const webhookSecret = "whsec_comelect_browser_fixture";
const callback = `http://127.0.0.1:${shopBackendPort}/api/v1/commerce/webhooks/stripe`;

type Intent = {
  id: string;
  object: "payment_intent";
  amount: number;
  amount_received: number;
  client_secret: string;
  currency: string;
  metadata: Record<string, string>;
  status: string;
};

function json(response: ServerResponse, data: unknown, status = 200) {
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(data));
}

async function body(request: IncomingMessage) {
  const parts: Buffer[] = [];
  for await (const part of request) parts.push(Buffer.from(part));
  return new URLSearchParams(Buffer.concat(parts).toString());
}

export function stripeFixture() {
  const intents = new Map<string, Intent>();
  const idempotency = new Map<string, { body: string; intent: Intent }>();
  const refundKeys = new Map<string, { id: string; object: string; amount: number; status: string }>();
  let eventId = 0;

  async function webhook(type: string, object: unknown) {
    const created = Math.floor(Date.now() / 1000);
    const raw = JSON.stringify({ id: `evt_fixture_${++eventId}`, object: "event", created, livemode: false, type, data: { object } });
    const signature = createHmac("sha256", webhookSecret).update(`${created}.${raw}`).digest("hex");
    const result = await fetch(callback, {
      method: "POST",
      headers: { "content-type": "application/json", "stripe-signature": `t=${created},v1=${signature}` },
      body: raw,
    });
    if (!result.ok) throw new Error(`ComElect rejected fixture event ${type}: ${result.status}.`);
  }

  async function confirm(intent: Intent, outcome: string) {
    switch (outcome) {
      case "declined":
        intent.status = "requires_payment_method";
        await webhook("payment_intent.payment_failed", intent);
        return { error: { type: "card_error", code: "card_declined", message: "Your card was declined." } };
      case "processing":
        intent.status = "processing";
        await webhook("payment_intent.processing", intent);
        break;
      case "requires_action":
        intent.status = "requires_action";
        break;
      case "succeeded":
      case "lost":
        intent.status = "succeeded";
        intent.amount_received = intent.amount;
        await webhook("payment_intent.succeeded", intent);
        break;
      default:
        throw new Error("Unknown test payment outcome.");
    }
    return { paymentIntent: intent };
  }

  return {
    key, webhookSecret,
    async settle(reference: string) {
      const intent = [...intents.values()].find((entry) => entry.metadata.checkout_reference === reference);
      if (!intent) throw new Error("No intent for that order.");
      await confirm(intent, "succeeded");
    },
    async request(request: IncomingMessage, response: ServerResponse) {
      const url = new URL(request.url ?? "/", "https://127.0.0.1");
      const route = /^\/v1\/payment_intents\/([^/]+)(?:\/(cancel|confirm))?$/.exec(url.pathname);
      const method = request.method;
      if (route?.[2] === "confirm" && method === "POST") {
        const input = await body(request);
        const intent = intents.get(route[1]);
        if (!intent || input.get("client_secret") !== intent.client_secret) {
          return json(response, { error: { code: "resource_missing", message: "Unknown payment intent." } }, 404);
        }
        const outcome = input.get("outcome") ?? "succeeded";
        const result = await confirm(intent, outcome);
        if (outcome === "lost") response.destroy();
        else json(response, result);
        return;
      }
      if (request.headers.authorization !== `Bearer ${key}`) {
        return json(response, { error: { type: "invalid_request_error", message: "Incorrect fixture key." } }, 401);
      }
      if (url.pathname === "/v1/payment_intents" && method === "POST") {
        const input = await body(request);
        const idempotencyKey = request.headers["idempotency-key"];
        const amount = Number(input.get("amount"));
        const currency = input.get("currency") ?? "";
        if (typeof idempotencyKey !== "string" || !Number.isSafeInteger(amount) || amount < 1 || !/^[a-z]{3}$/.test(currency)) {
          return json(response, { error: { type: "invalid_request_error", message: "Invalid fixture PaymentIntent." } }, 400);
        }
        const replay = idempotency.get(idempotencyKey);
        if (replay) {
          if (replay.body !== input.toString()) {
            return json(response, { error: { type: "idempotency_error", message: "Parameters changed." } }, 400);
          }
          return json(response, replay.intent);
        }
        const id = `pi_fixture_${intents.size + 1}`;
        const metadata = Object.fromEntries([...input].flatMap(([name, value]) => {
          const field = /^metadata\[([^\]]+)\]$/.exec(name);
          return field ? [[field[1], value]] : [];
        }));
        const intent: Intent = {
          id, object: "payment_intent", client_secret: id + "_secret_fixture",
          amount, currency, amount_received: 0, status: "requires_payment_method", metadata,
        };
        intents.set(id, intent);
        idempotency.set(idempotencyKey, { body: input.toString(), intent });
        return json(response, intent);
      }
      if (route) {
        const intent = intents.get(route[1]);
        if (intent && method === "GET" && !route[2]) return json(response, intent);
        if (intent && method === "POST" && route[2] === "cancel") {
          if (intent.status === "succeeded") {
            return json(response, { error: { type: "invalid_request_error", code: "payment_intent_unexpected_state", message: "Already paid." } }, 400);
          }
          intent.status = "canceled";
          await webhook("payment_intent.canceled", intent);
          return json(response, intent);
        }
      }
      if (url.pathname === "/v1/refunds" && method === "POST") {
        const input = await body(request);
        const intent = intents.get(input.get("payment_intent") ?? "");
        const idempotencyKey = request.headers["idempotency-key"];
        const amount = Number(input.get("amount") ?? intent?.amount);
        if (!intent || intent.status !== "succeeded" || typeof idempotencyKey !== "string" ||
          !Number.isSafeInteger(amount) || amount < 1 || amount > intent.amount) {
          return json(response, { error: { type: "invalid_request_error", message: "Invalid fixture refund." } }, 400);
        }
        const prior = refundKeys.get(idempotencyKey);
        if (prior) return json(response, prior);
        const refunded = [...refundKeys.values()].filter((refund) => refund.id.startsWith("re_" + intent.id + "_"))
          .reduce((total, refund) => total + refund.amount, 0) + amount;
        if (refunded > intent.amount) return json(response, { error: { type: "invalid_request_error", message: "Already refunded." } }, 400);
        const refund = { id: `re_${intent.id}_${refundKeys.size + 1}`, object: "refund", amount, status: "succeeded" };
        refundKeys.set(idempotencyKey, refund);
        await webhook("charge.refunded", {
          id: "ch_" + intent.id, object: "charge", payment_intent: intent.id,
          currency: intent.currency, paid: true, amount: intent.amount, amount_refunded: refunded, refunded: refunded === intent.amount,
        });
        return json(response, refund);
      }
      return json(response, { error: { type: "invalid_request_error", code: "resource_missing", message: "Unknown fixture route." } }, 404);
    },
  };
}
