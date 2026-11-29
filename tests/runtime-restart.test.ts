// @vitest-environment node
import { spawn, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { createServer as createHttpsServer } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { CreateBucketCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { smtpFixture, textFromMessage, tokenFromMessage } from "./smtp-fixture";
import { s3Fixture, testS3Credentials } from "./s3-fixture";
import { type CommerceEvent, verifyWebhook } from "@/src/integrations/events/contract";

const database = process.env.COMMERCE_TEST_DATABASE;

function run(script: string, env: NodeJS.ProcessEnv) {
  const child = spawn(process.execPath, ["scripts/" + script + ".mjs"], { env, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });
  const exited = new Promise<number | null>((resolve) => child.once("close", resolve));
  return {
    exited,
    output: () => output,
    stop: async () => {
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
      await exited;
    },
  };
}

async function freePort() {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  if (!address || typeof address === "string") throw new Error("A loopback port is required.");
  return address.port;
}

async function waitUntil<T>(read: () => Promise<T | undefined>) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const value = await read().catch(() => undefined);
    if (value !== undefined) return value;
    await delay(150);
  }
  throw new Error("The local runtime verification timed out.");
}

describe.skipIf(!database || process.env.COMMERCE_TEST_RUNTIME !== "1")("built runtime with PostgreSQL", () => {
  it("gates startup and resumes pending mail and webhooks while retaining catalog and media", async () => {
    const uri = new URL(database!);
    if (uri.hostname !== "127.0.0.1" || !/^\/comelect_(ci|f3\w*)$/.test(uri.pathname)) {
      throw new Error("Runtime smoke test requires a designated loopback database.");
    }
    const media = await mkdtemp(join(tmpdir(), "comelect-runtime-"));
    const pgClient = new pg.Client({ connectionString: database });
    const port = await freePort();
    const origin = "http://127.0.0.1:" + port;
    const env: NodeJS.ProcessEnv = {
      ...process.env, NODE_ENV: "production", HOSTNAME: "127.0.0.1", PORT: String(port), APP_URL: origin,
      DATABASE_URI: database, PAYLOAD_SECRET: "comelect-runtime-smoke-fixture-0000",
      STORAGE_DRIVER: "local", MEDIA_PATH: media, MEDIA_PUBLIC_URL: "", PAYMENT_PROVIDER: "none",
      SMTP_URL: "", MAIL_FROM: "", BOOTSTRAP_CODE: "", BOOTSTRAP_EXPIRES_AT: "", NEXT_TELEMETRY_DISABLED: "1",
      COMMERCE_WEBHOOK_URL: "", COMMERCE_WEBHOOK_SECRET: "",
    };
    const restoreName = "comelect_restore_" + randomUUID().replaceAll("-", "");
    let restoreCreated = false;
    let app: ReturnType<typeof run> | undefined;
    let smtp: Awaited<ReturnType<typeof smtpFixture>> | undefined;
    let s3: Awaited<ReturnType<typeof s3Fixture>> | undefined;
    let webhook: ReturnType<typeof createHttpsServer> | undefined;
    try {
      const missing = new URL(uri);
      missing.pathname = "/comelect_nonexistent_" + randomUUID().replaceAll("-", "");
      const unavailable = { ...env, DATABASE_URI: missing.href };
      const migrator = run("migrate", unavailable);
      expect(await migrator.exited).toBe(1);
      const blockedApp = run("start", unavailable);
      expect(await blockedApp.exited).toBe(1);
      expect(blockedApp.output()).toContain("La base de datos no está lista");
      expect(await fetch(origin + "/api/v1/commerce/health/live").then((r) => r.ok, () => false)).toBe(false);

      await pgClient.connect();
      await pgClient.query("SELECT pg_advisory_lock(2133534011)");
      const concurrent = run("migrate", env);
      expect(await concurrent.exited).toBe(1);
      expect(concurrent.output()).toContain("Ya se está ejecutando una migración");
      await pgClient.query("SELECT pg_advisory_unlock(2133534011)");

      const image = await sharp({
        create: { width: 12, height: 12, channels: 3, background: "#348989" },
      }).png().toBuffer();
      const filename = randomUUID() + ".png";
      await writeFile(join(media, filename), image);
      await pgClient.query(
        "INSERT INTO media (alt, filename, mime_type, filesize, width, height) VALUES ($1,$2,'image/png',$3,12,12)",
        ["Synthetic runtime fixture", filename, image.length],
      );
      const slug = "runtime-" + randomUUID();
      await pgClient.query(`
        INSERT INTO products (title,slug,description,price,stock,is_active)
        VALUES ('Runtime fixture',$1,'{}'::jsonb,116,3,true)
      `, [slug]);
      const checkServer = async () => {
        const response = await waitUntil(async () => {
          const status = await fetch(origin + "/api/v1/commerce/health/ready");
          if (status.ok) return status;
        });
        expect(await response.json()).toEqual({ status: "ok" });
      };
      const checkData = async () => {
        const product = await fetch(origin + "/api/v1/commerce/products/" + slug);
        expect(await product.json()).toMatchObject({ title: "Runtime fixture" });
        const response = await fetch(origin + "/api/media/file/" + filename);
        expect(Buffer.from(await response.arrayBuffer())).toEqual(image);
      };

      app = run("start", env);
      await checkServer();
      await checkData();
      const catalog = await fetch(origin + "/checkout");
      expect(await catalog.text()).toContain("Compra en línea no disponible");
      const orderNumber = "ORD-" + randomUUID();
      const { rows: [reservedOrder] } = await pgClient.query<{ order_id: number }>(`
        WITH fixture AS (
          INSERT INTO orders (order_number,guest_email,subtotal,shipping,tax,total,shipping_address_street,
            shipping_address_city,shipping_address_state,shipping_address_zip_code,shipping_address_country,payment_status)
          VALUES ($1,'runtime@example.invalid',116,0,16,116,'Fixture','Ciudad','CDMX','06000','MX','paid') RETURNING id
        )
        INSERT INTO guest_tracking_mail (order_id) SELECT id FROM fixture RETURNING order_id
      `, [orderNumber]);
      await app.stop();
      app = undefined;

      const keyPath = join(media, "fixture.key");
      const certPath = join(media, "fixture.pem");
      execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
        "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
        "-keyout", keyPath, "-out", certPath], { stdio: "ignore" });
      const tls = { key: await readFile(keyPath), cert: await readFile(certPath) };
      const signingSecret = "synthetic-runtime-webhook-signing-secret";
      const received = new Map<string, CommerceEvent>();
      const receiver = createHttpsServer(tls, async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk);
        const event = verifyWebhook(Buffer.concat(chunks).toString("utf8"),
          new Headers(req.headers as Record<string, string>), signingSecret);
        if (!event || req.method !== "POST") {
          res.writeHead(400).end();
          return;
        }
        received.set(event.subject, event);
        res.writeHead(204).end();
      });
      webhook = receiver;
      await new Promise<void>((resolve, reject) => receiver.once("error", reject).listen(0, "127.0.0.1", resolve));
      const address = receiver.address();
      if (!address || typeof address === "string") throw new Error("The webhook receiver did not start.");
      app = run("start", { ...env, COMMERCE_WEBHOOK_URL: `https://127.0.0.1:${address.port}`,
        COMMERCE_WEBHOOK_SECRET: signingSecret, NODE_EXTRA_CA_CERTS: certPath });
      await checkServer();
      const orderEvent = await waitUntil(async () => received.get("order:" + reservedOrder.order_id));
      expect(orderEvent).toMatchObject({ type: "commerce.order.created.v1", data: { orderId: reservedOrder.order_id } });
      await app.stop();
      app = undefined;

      smtp = await smtpFixture(tls);
      app = run("start", {
        ...env, SMTP_URL: smtp.url, MAIL_FROM: "fixture@example.invalid", NODE_EXTRA_CA_CERTS: certPath,
      });
      await checkServer();
      await checkData();
      const message = await waitUntil(async () => smtp!.messages.find((entry) => textFromMessage(entry).includes(orderNumber)));
      const tracking = await fetch(origin + "/api/v1/commerce/orders/track", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenFromMessage(message) }),
      });
      expect(await tracking.json()).toMatchObject({ orderNumber, paymentStatus: "paid" });
      const delivered = await waitUntil(async () => {
        const { rows } = await pgClient.query(`
          SELECT m.sent_at FROM guest_tracking_mail m JOIN orders o ON o.id=m.order_id WHERE o.order_number=$1
        `, [orderNumber]);
        return rows[0]?.sent_at || undefined;
      });
      expect(delivered).toBeTruthy();
      await app.stop();
      app = undefined;

      if (process.env.COMMERCE_TEST_RESTORE === "1") {
        const dump = join(media, "backup.dump");
        const backupMedia = join(media, "backup-media");
        const restoredMedia = join(media, "restored-media");
        await mkdir(backupMedia);
        await mkdir(restoredMedia);
        const pgEnv = {
          ...process.env, PGHOST: uri.hostname, PGPORT: uri.port || "5432",
          PGUSER: decodeURIComponent(uri.username), PGPASSWORD: decodeURIComponent(uri.password),
        };
        const command = (name: string, args: string[]) =>
          execFileSync(name, args, { env: pgEnv, stdio: ["ignore", "pipe", "pipe"] });
        command("pg_dump", ["--format=custom", "--file=" + dump, "--dbname=" + uri.pathname.slice(1)]);
        await copyFile(join(media, filename), join(backupMedia, filename));
        await pgClient.query(`CREATE DATABASE "${restoreName}"`);
        restoreCreated = true;
        command("pg_restore", ["--exit-on-error", "--no-owner", "--no-privileges", "--dbname=" + restoreName, dump]);
        await copyFile(join(backupMedia, filename), join(restoredMedia, filename));
        const restored = new URL(uri);
        restored.pathname = "/" + restoreName;
        app = run("start", { ...env, DATABASE_URI: restored.href, MEDIA_PATH: restoredMedia });
        await checkServer();
        await checkData();
        const order = await fetch(origin + "/api/v1/commerce/orders/track", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: tokenFromMessage(message) }),
        });
        expect(await order.json()).toMatchObject({ orderNumber, paymentStatus: "paid" });
        await app.stop();
        app = undefined;
      }

      s3 = await s3Fixture(await mkdtemp(join(media, "objects-")));
      const bucket = "comelect-runtime";
      const sdk = new S3Client({
        endpoint: s3.endpoint, region: "us-east-1", forcePathStyle: true, credentials: testS3Credentials,
        requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
      });
      try {
        await sdk.send(new CreateBucketCommand({ Bucket: bucket }));
        await sdk.send(new PutObjectCommand({ Bucket: bucket, Key: filename, Body: image, ContentType: "image/png" }));
      } finally {
        sdk.destroy();
      }
      app = run("start", {
        ...env, STORAGE_DRIVER: "s3", MEDIA_PATH: join(media, "unavailable"),
        S3_ENDPOINT: s3.endpoint, S3_REGION: "us-east-1", S3_BUCKET: bucket, S3_FORCE_PATH_STYLE: "true",
        S3_ACCESS_KEY_ID: testS3Credentials.accessKeyId, S3_SECRET_ACCESS_KEY: testS3Credentials.secretAccessKey,
      });
      await checkServer();
      await checkData();
    } catch (error) {
      await app?.stop();
      if (app?.output()) console.error(app.output());
      throw error;
    } finally {
      await app?.stop();
      await smtp?.stop();
      await s3?.stop();
      if (webhook?.listening) await new Promise<void>((resolve) => webhook!.close(() => resolve()));
      try {
        if (restoreCreated) await pgClient.query(`DROP DATABASE "${restoreName}" WITH (FORCE)`);
      } finally {
        await pgClient.end().catch(() => {});
        await rm(media, { recursive: true, force: true });
      }
    }
  }, 90_000);
});
