import { describe, expect, it } from "vitest";
import { readRuntimeConfig } from "../src/config/runtime";
import { mediaFileURL } from "../src/payload/storage/media-path";

const defaults = {
  DATABASE_URI: "postgresql://demo:private-value@127.0.0.1/comelect",
  PAYLOAD_SECRET: "test-fixture-only-long-enough-for-payload",
};

describe("runtime configuration", () => {
  it("starts in catalog mode with local media and no cloud, payment or mail settings", () => {
    expect(readRuntimeConfig(defaults)).toMatchObject({
      origin: "http://localhost:3000", port: 3000, hostname: "0.0.0.0",
      storage: { driver: "local" }, payments: { provider: "none" },
    });
    expect(readRuntimeConfig(defaults).smtp).toBeUndefined();
  });

  it("builds without service credentials and isolates an inherited runtime configuration", () => {
    expect(readRuntimeConfig({
      ...defaults, NODE_ENV: "production", PAYMENT_PROVIDER: "stripe", STORAGE_DRIVER: "s3", APP_URL: "https://published.example.invalid",
    }, "build")).toMatchObject({
      origin: "http://localhost:3000", storage: { driver: "local" }, payments: { provider: "none" },
    });
  });

  it("validates runtime mode, hides secret values and requires a canonical public origin", () => {
    expect(() => readRuntimeConfig({ ...defaults, DATABASE_URI: "http://token:password@example.invalid" }))
      .toThrow(/DATABASE_URI/);
    expect(() => readRuntimeConfig({ ...defaults, NODE_ENV: "production" })).toThrow(/APP_URL/);
    expect(() => readRuntimeConfig({ ...defaults, APP_URL: "https://wrong:secret@example.invalid/path" }))
      .toThrow("Configuración inválida: APP_URL.");
    expect(() => readRuntimeConfig({ ...defaults, PORT: "65536" })).toThrow(/PORT/);
    expect(() => readRuntimeConfig({ ...defaults, PAYMENT_PROVIDER: "stripe" })).toThrow(/STRIPE_SECRET_KEY/);
    expect(() => readRuntimeConfig({ ...defaults, SMTP_URL: "smtp://smtp.example.invalid" })).toThrow(/MAIL_FROM/);
  });

  it("admits role-based S3 credentials, legacy R2 aliases and opt-in public HTTPS media", () => {
    expect(readRuntimeConfig({ ...defaults, STORAGE_DRIVER: "s3", S3_REGION: "us-west-2", S3_BUCKET: "comelect" }).storage)
      .toEqual({ driver: "s3", region: "us-west-2", bucket: "comelect", forcePathStyle: false });
    expect(readRuntimeConfig({ ...defaults, STORAGE_DRIVER: "s3", R2_ENDPOINT: "https://sample.r2.cloudflarestorage.com",
      R2_BUCKET: "comelect", R2_ACCESS_KEY_ID: "test", R2_SECRET_ACCESS_KEY: "private-value" }).storage)
      .toMatchObject({ driver: "s3", region: "auto", forcePathStyle: true, bucket: "comelect" });
    expect(() => readRuntimeConfig({ ...defaults, MEDIA_PUBLIC_URL: "javascript:alert(1)" })).toThrow(/MEDIA_PUBLIC_URL/);
    expect(mediaFileURL("Boceto № 1.png")).toBe("/api/media/file/Boceto%20%E2%84%96%201.png");
    expect(mediaFileURL("hello.png", "https://media.example.invalid/shop")).toBe("https://media.example.invalid/shop/hello.png");
    expect(() => mediaFileURL("../secret")).toThrow();
  });
});
