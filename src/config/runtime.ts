import { resolve } from "node:path";
import { z } from "zod";

export type LocalStorage = { driver: "local"; directory: string };
export type S3Storage = {
  driver: "s3"; bucket: string; region: string; endpoint?: string; forcePathStyle: boolean;
  credentials?: { accessKeyId: string; secretAccessKey: string };
};
export type PaymentConfig = { provider: "none" } | {
  provider: "stripe"; secretKey: string; publishableKey: string; webhookSecret: string; live: boolean;
};
export type CommerceWebhookConfig = { endpoint: string; secret: string };
type Environment = Readonly<Record<string, string | undefined>>;

export class ConfigurationError extends Error {
  constructor(variable: string) {
    super(`Configuración inválida: ${variable}.`);
  }
}

function invalid(variable: string): never {
  throw new ConfigurationError(variable);
}

function value(env: Environment, key: string) {
  return env[key]?.trim() || undefined;
}

function url(raw: string, variable: string, protocols: string[]) {
  let result: URL;
  try {
    result = new URL(raw);
  } catch {
    invalid(variable);
  }
  if (!result.hostname || !protocols.includes(result.protocol)) invalid(variable);
  return result;
}

const loopback = ["localhost", "127.0.0.1", "[::1]"];

export function configuredOrigin(env: Environment = process.env) {
  const raw = value(env, "APP_URL") ?? value(env, "NEXT_PUBLIC_SITE_URL");
  if (!raw) return;
  const origin = url(raw, "APP_URL", ["https:", "http:"]);
  if (origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash
    || (env.NODE_ENV === "production" && origin.protocol !== "https:" && !loopback.includes(origin.hostname))) {
    invalid("APP_URL");
  }
  return origin.origin;
}

export function paymentConfiguration(env: Environment = process.env): PaymentConfig {
  const provider = value(env, "PAYMENT_PROVIDER") ?? "none";
  if (provider === "none") return { provider };
  if (provider !== "stripe") invalid("PAYMENT_PROVIDER");
  const secretKey = value(env, "STRIPE_SECRET_KEY");
  const publishableKey = value(env, "STRIPE_PUBLISHABLE_KEY") ?? value(env, "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY");
  const webhookSecret = value(env, "STRIPE_WEBHOOK_SECRET");
  const live = secretKey?.startsWith("sk_live_") ?? false;
  const mode = live ? "live" : "test";
  if (!secretKey || !new RegExp(`^sk_${mode}_[A-Za-z0-9_]+$`).test(secretKey)) invalid("STRIPE_SECRET_KEY");
  if (!publishableKey || !new RegExp(`^pk_${mode}_[A-Za-z0-9_]+$`).test(publishableKey)) invalid("STRIPE_PUBLISHABLE_KEY");
  if (!webhookSecret || !/^whsec_[A-Za-z0-9_-]+$/.test(webhookSecret)) invalid("STRIPE_WEBHOOK_SECRET");
  return { provider, secretKey, publishableKey, webhookSecret, live };
}

export function smtpConfiguration(env: Environment = process.env) {
  const raw = value(env, "SMTP_URL");
  const address = value(env, "MAIL_FROM");
  if (!raw && !address) return;
  if (!raw) invalid("SMTP_URL");
  if (!address || !z.email().safeParse(address).success) invalid("MAIL_FROM");
  const endpoint = url(raw, "SMTP_URL", ["smtp:", "smtps:"]);
  if (endpoint.search || endpoint.hash || (endpoint.pathname && endpoint.pathname !== "/")
    || (endpoint.password && !endpoint.username)) invalid("SMTP_URL");
  const secure = endpoint.protocol === "smtps:";
  const local = loopback.includes(endpoint.hostname) && env.NODE_ENV !== "production";
  let auth: { user: string; pass: string } | undefined;
  try {
    if (endpoint.username) auth = { user: decodeURIComponent(endpoint.username), pass: decodeURIComponent(endpoint.password) };
  } catch {
    invalid("SMTP_URL");
  }
  return {
    address,
    options: {
      host: endpoint.hostname.replace(/^\[|\]$/g, ""), port: Number(endpoint.port || (secure ? 465 : 587)),
      secure, requireTLS: !secure && !local, auth,
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
      disableFileAccess: true, disableUrlAccess: true,
    },
  };
}

function commerceWebhookConfiguration(env: Environment): CommerceWebhookConfig | undefined {
  const raw = value(env, "COMMERCE_WEBHOOK_URL");
  const secret = value(env, "COMMERCE_WEBHOOK_SECRET");
  if (!raw && !secret) return;
  if (!raw) invalid("COMMERCE_WEBHOOK_URL");
  const endpoint = url(raw, "COMMERCE_WEBHOOK_URL", ["https:", "http:"]);
  const insecureLocal = env.NODE_ENV !== "production" && loopback.includes(endpoint.hostname);
  if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash
    || (endpoint.protocol !== "https:" && !insecureLocal)) invalid("COMMERCE_WEBHOOK_URL");
  if (!secret || secret.length < 32) invalid("COMMERCE_WEBHOOK_SECRET");
  return { endpoint: endpoint.href, secret };
}

function storageConfiguration(env: Environment): LocalStorage | S3Storage {
  const driver = value(env, "STORAGE_DRIVER") ?? "local";
  if (driver === "local") return { driver, directory: resolve(value(env, "MEDIA_PATH") ?? "./data/media") };
  if (driver !== "s3") invalid("STORAGE_DRIVER");
  const legacy = !value(env, "S3_ENDPOINT") && !!value(env, "R2_ENDPOINT");
  const rawEndpoint = value(env, legacy ? "R2_ENDPOINT" : "S3_ENDPOINT");
  const bucket = value(env, "S3_BUCKET") ?? value(env, "R2_BUCKET");
  const region = value(env, "S3_REGION") ?? (legacy ? "auto" : value(env, "AWS_REGION"));
  const accessKeyId = value(env, "S3_ACCESS_KEY_ID") ?? value(env, "R2_ACCESS_KEY_ID");
  const secretAccessKey = value(env, "S3_SECRET_ACCESS_KEY") ?? value(env, "R2_SECRET_ACCESS_KEY");
  const forcePath = value(env, "S3_FORCE_PATH_STYLE");
  if (!bucket || !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket) || bucket.includes("..")) invalid("S3_BUCKET");
  if (!region || !/^[a-z0-9-]+$/.test(region)) invalid("S3_REGION");
  if (accessKeyId && !secretAccessKey) invalid("S3_SECRET_ACCESS_KEY");
  if (secretAccessKey && !accessKeyId) invalid("S3_ACCESS_KEY_ID");
  if (forcePath && forcePath !== "true" && forcePath !== "false") invalid("S3_FORCE_PATH_STYLE");
  const endpoint = rawEndpoint ? url(rawEndpoint, "S3_ENDPOINT", ["https:", "http:"]) : undefined;
  if (endpoint && (endpoint.username || endpoint.password || endpoint.hash || endpoint.search)) invalid("S3_ENDPOINT");
  return {
    driver, region, bucket, forcePathStyle: forcePath ? forcePath === "true" : !!endpoint,
    ...(endpoint && { endpoint: endpoint.href.replace(/\/$/, "") }),
    ...(accessKeyId && secretAccessKey && { credentials: { accessKeyId, secretAccessKey } }),
  };
}

export function readRuntimeConfig(env: Environment = process.env, mode: "runtime" | "build" = "runtime") {
  // A build evaluates the Payload schema without initializing any deployed provider.
  if (mode === "build") return {
    databaseURI: "postgresql://127.0.0.1:1/comelect_build",
    payloadSecret: "comelect-build-only-placeholder-never-used-at-runtime",
    hostname: "0.0.0.0", port: 3000, origin: "http://localhost:3000",
    storage: { driver: "local", directory: resolve("./data/media") } as LocalStorage,
    payments: { provider: "none" } as PaymentConfig, logLevel: "info" as const,
    smtp: undefined, commerceWebhook: undefined, mediaPublicURL: undefined,
  };

  const databaseURI = value(env, "DATABASE_URI");
  const payloadSecret = value(env, "PAYLOAD_SECRET");
  if (!databaseURI || !url(databaseURI, "DATABASE_URI", ["postgres:", "postgresql:"]).pathname.slice(1)) invalid("DATABASE_URI");
  if (!payloadSecret || (env.NODE_ENV === "production" && payloadSecret.length < 32)) invalid("PAYLOAD_SECRET");
  const portText = value(env, "PORT") ?? "3000";
  const port = Number(portText);
  if (!/^\d+$/.test(portText) || port < 1 || port > 65535) invalid("PORT");
  const hostname = value(env, "HOSTNAME") ?? "0.0.0.0";
  if (!/^[a-z0-9.:-]+$/i.test(hostname)) invalid("HOSTNAME");
  const origin = configuredOrigin(env);
  if (!origin && env.NODE_ENV === "production") invalid("APP_URL");
  const rawMedia = value(env, "MEDIA_PUBLIC_URL");
  const media = rawMedia ? url(rawMedia, "MEDIA_PUBLIC_URL", ["https:"]) : undefined;
  if (media && (media.username || media.password || media.search || media.hash)) invalid("MEDIA_PUBLIC_URL");
  const logLevels = z.enum(["trace", "debug", "info", "warn", "error", "fatal", "silent"]);
  const logLevel = logLevels.safeParse(value(env, "LOG_LEVEL") ?? "info");
  if (!logLevel.success) invalid("LOG_LEVEL");
  return {
    databaseURI, payloadSecret, port, hostname, origin: origin ?? `http://localhost:${port}`,
    storage: storageConfiguration(env), payments: paymentConfiguration(env), smtp: smtpConfiguration(env),
    commerceWebhook: commerceWebhookConfiguration(env),
    mediaPublicURL: media?.href.replace(/\/$/, ""), logLevel: logLevel.data,
  };
}

export const payloadRuntimeConfig = () =>
  readRuntimeConfig(process.env, process.env.COMELECT_BUILD === "1" ? "build" : "runtime");
