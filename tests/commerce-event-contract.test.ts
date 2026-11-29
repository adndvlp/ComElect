// @vitest-environment node
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { commerceEvent, verifyWebhook } from "@/src/integrations/events/contract";
import { readRuntimeConfig } from "@/src/config/runtime";

const secret = "synthetic-webhook-signing-key-for-tests";
const timestamp = 1_800_000_000;
const event = {
  id: "cec1707a-f16d-462f-a752-ca3fb1af01b1",
  type: "commerce.stock.changed.v1",
  source: "ef508951-85d2-4e90-93f2-a1bf2de49578",
  subject: "variant:3",
  sequence: "9007199254740993",
  occurredAt: "2026-12-01T12:00:00.000Z",
  data: { productId: 2, variantId: 3, onHand: 7, available: 6 },
};

describe("Commerce event consumer contract", () => {
  it("validates the signed raw body, the timestamp and the versioned event", () => {
    const body = JSON.stringify(event);
    const sign = () => createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
    const headers = new Headers({
      "Comelect-Webhook-Timestamp": String(timestamp),
      "Comelect-Webhook-Signature": "v1=" + sign(),
    });
    expect(verifyWebhook(body, headers, secret, timestamp)).toEqual(event);
    expect(verifyWebhook(" " + body, headers, secret, timestamp)).toBeNull();
    expect(verifyWebhook(body, headers, secret, timestamp + 301)).toBeNull();
    expect(verifyWebhook(body, headers, secret, timestamp - 301)).toBeNull();
    expect(verifyWebhook(body, new Headers(), secret, timestamp)).toBeNull();
    expect(commerceEvent.safeParse({ ...event, type: "commerce.stock.changed.v2" }).success).toBe(false);
    expect(commerceEvent.safeParse({ ...event, data: { ...event.data, email: "demo@example.invalid" } }).success)
      .toBe(false);
  });

  it("requires a receiver and a signing secret, with plaintext reserved for local development", () => {
    const config = {
      DATABASE_URI: "postgresql://127.0.0.1/comelect",
      PAYLOAD_SECRET: "synthetic-payload-signing-key-for-tests",
      APP_URL: "https://shop.example.invalid",
    };
    const webhook = { COMMERCE_WEBHOOK_URL: "https://consumer.example.invalid/receive", COMMERCE_WEBHOOK_SECRET: secret };
    expect(readRuntimeConfig(config).commerceWebhook).toBeUndefined();
    expect(readRuntimeConfig({ ...config, ...webhook }).commerceWebhook)
      .toEqual({ endpoint: webhook.COMMERCE_WEBHOOK_URL, secret });
    expect(readRuntimeConfig({ ...config, ...webhook }, "build").commerceWebhook).toBeUndefined();
    expect(() => readRuntimeConfig({ ...config, COMMERCE_WEBHOOK_SECRET: secret })).toThrow("COMMERCE_WEBHOOK_URL");
    expect(() => readRuntimeConfig({ ...config, COMMERCE_WEBHOOK_URL: webhook.COMMERCE_WEBHOOK_URL }))
      .toThrow("COMMERCE_WEBHOOK_SECRET");
    for (const endpoint of ["http://consumer.example.invalid", "http://127.0.0.1:4500", "https://token@example.invalid", "https://example.invalid/?token=x"]) {
      expect(() => readRuntimeConfig({ ...config, ...webhook, NODE_ENV: "production", COMMERCE_WEBHOOK_URL: endpoint }))
        .toThrow("COMMERCE_WEBHOOK_URL");
    }
    expect(readRuntimeConfig({ ...config, ...webhook, COMMERCE_WEBHOOK_URL: "http://127.0.0.1:4500" }).commerceWebhook)
      .toBeDefined();
  });
});
