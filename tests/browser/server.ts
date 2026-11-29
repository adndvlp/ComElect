import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer, request as httpRequest } from "node:http";
import { createServer as createTLS, request as httpsRequest } from "node:https";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
import pg from "pg";
import { smtpFixture, tokenFromMessage } from "../smtp-fixture.js";
import { catalogBackendPort, catalogOrigin, catalogPort, controlPort, shopBackendPort, shopOrigin, shopPort } from "./network.js";
import { stripeFixture } from "./stripe-server.js";

const base = process.env.COMMERCE_TEST_DATABASE;
const address = new URL(base ?? "postgresql://invalid");
if (address.hostname !== "127.0.0.1" || !/^\/comelect_(?:ci|f[1-4]\w*)$/.test(address.pathname)) {
  throw new Error("COMMERCE_TEST_DATABASE must name a disposable ComElect database on 127.0.0.1.");
}

const cwd = await mkdtemp(join(tmpdir(), "comelect-browser-"));
const db = new pg.Client({ connectionString: base });
const database = "comelect_browser_" + randomUUID().replaceAll("-", "");
const setupCode = "browser-only-setup-code-0123456789ABC";
let databaseCreated = false;
let ready = false;
let stop = () => {};
const lifetime = new Promise<void>((startStop) => { stop = startStop; });
process.once("SIGTERM", stop);
process.once("SIGINT", stop);

function run(command: string, args: string[], env?: NodeJS.ProcessEnv) {
  const child = spawn(command, args, { env, stdio: command === "openssl" ? "ignore" : "inherit" });
  const exit = once(child, "close").then(([code]) => code === 0);
  return { child, exit };
}

async function runOnce(command: string, args: string[], env?: NodeJS.ProcessEnv) {
  if (!await run(command, args, env).exit) throw new Error(`Fixture command failed: ${args[0] ?? command}`);
}

try {
  await db.connect();
  await db.query(`CREATE DATABASE "${database}"`);
  databaseCreated = true;
  address.pathname = "/" + database;
  const cert = join(cwd, "cert.pem");
  const key = join(cwd, "key.pem");
  await runOnce("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
    "-subj", "/CN=127.0.0.1", "-addext", "subjectAltName=IP:127.0.0.1", "-keyout", key, "-out", cert]);
  const tls = { key: await readFile(key), cert: await readFile(cert) };
  const smtp = await smtpFixture(tls);
  const stripe = stripeFixture();
  const stripeTLS = createTLS(tls, (request, response) => {
    stripe.request(request, response).catch((error: Error) => {
      console.error(error.message);
      if (!response.headersSent) response.writeHead(500).end();
    });
  });
  stripeTLS.listen(0, "127.0.0.1");
  await once(stripeTLS, "listening");
  const stripeAddress = stripeTLS.address();
  if (!stripeAddress || typeof stripeAddress === "string") throw new Error("Stripe TLS did not bind.");
  function frontend(port: number, upstreamPort: number) {
    const proxy = createTLS(tls, (request, response) => {
      const upstream = httpRequest({
        hostname: "127.0.0.1", port: upstreamPort, path: request.url, method: request.method,
        headers: {
          ...request.headers,
          "x-forwarded-proto": "https",
          "x-forwarded-host": request.headers.host ?? "127.0.0.1",
          "x-forwarded-port": String(port),
        },
      }, (result) => {
        response.writeHead(result.statusCode ?? 502, result.headers);
        result.pipe(response);
      });
      upstream.on("error", () => {
        if (response.headersSent) response.destroy();
        else response.writeHead(502).end();
      });
      response.on("close", () => upstream.destroy());
      request.pipe(upstream);
    });
    proxy.listen(port, "127.0.0.1");
    return proxy;
  }
  const env: NodeJS.ProcessEnv = {
    ...process.env, NODE_ENV: "production", HOSTNAME: "127.0.0.1", PORT: String(shopBackendPort),
    APP_URL: shopOrigin, DATABASE_URI: address.toString(), NEXT_TELEMETRY_DISABLED: "1",
    PAYLOAD_SECRET: "comelect-browser-only-payload-secret",
    BOOTSTRAP_CODE: setupCode, BOOTSTRAP_EXPIRES_AT: new Date(Date.now() + 3_600_000).toISOString(),
    STORAGE_DRIVER: "local", MEDIA_PATH: join(cwd, "media"), MEDIA_PUBLIC_URL: "",
    PAYMENT_PROVIDER: "stripe", STRIPE_SECRET_KEY: stripe.key, STRIPE_PUBLISHABLE_KEY: "pk_test_comelect_fixture",
    STRIPE_WEBHOOK_SECRET: stripe.webhookSecret, STRIPE_MODE: "test",
    SMTP_URL: smtp.url, MAIL_FROM: "fixture@example.test", NODE_EXTRA_CA_CERTS: cert,
    COMMERCE_WEBHOOK_URL: "", COMMERCE_WEBHOOK_SECRET: "",
    COMELECT_STRIPE_FIXTURE_PORT: String(stripeAddress.port),
  };
  const control = createServer((request, response) => {
    const url = request.url ?? "/";
    if (url === "/ready") {
      response.writeHead(ready ? 200 : 503).end();
    } else if (url === "/mail") {
      const links = smtp.messages.map((message) => shopOrigin + "/rastrear-pedido#token=" + tokenFromMessage(message));
      response.setHeader("content-type", "application/json").end(JSON.stringify({ links }));
    } else if (/^\/confirm\/v1\/payment_intents\/pi_fixture_\d+\/confirm$/.test(url) && request.method === "POST") {
      const forward = httpsRequest({
        hostname: "127.0.0.1", port: stripeAddress.port, ca: tls.cert,
        path: url.slice("/confirm".length), method: "POST",
      }, (upstream) => {
        response.writeHead(upstream.statusCode ?? 502);
        upstream.pipe(response);
      });
      forward.on("error", () => response.destroy());
      request.pipe(forward);
    } else if (url.startsWith("/settle/") && request.method === "POST") {
      stripe.settle(url.slice(8)).then(() => response.writeHead(204).end()).catch((error: Error) => {
        console.error(error.message);
        response.writeHead(500).end(error.message);
      });
    } else {
      response.writeHead(404).end();
    }
  });
  const apps: ReturnType<typeof run>[] = [];
  const frontends: ReturnType<typeof frontend>[] = [];
  try {
    control.listen(controlPort, "127.0.0.1");
    await once(control, "listening");
    await runOnce(process.execPath, ["scripts/migrate.mjs"], env);
    await runOnce("node_modules/.bin/tsx", ["scripts/seed-demo.ts"], { ...env, COMELECT_DEMO_SEED: "1" });
    apps.push(run(process.execPath, ["scripts/start.mjs"], {
      ...env, NODE_OPTIONS: `--import="${resolve("tests/browser/stripe-loopback.mjs")}"`,
    }));
    apps.push(run(process.execPath, ["scripts/start.mjs"], {
      ...env, APP_URL: catalogOrigin, PORT: String(catalogBackendPort), PAYMENT_PROVIDER: "none",
      STRIPE_SECRET_KEY: "", STRIPE_WEBHOOK_SECRET: "", STRIPE_PUBLISHABLE_KEY: "", SMTP_URL: "", MAIL_FROM: "",
    }));
    frontends.push(frontend(shopPort, shopBackendPort), frontend(catalogPort, catalogBackendPort));
    await Promise.all(frontends.map((proxy) => once(proxy, "listening")));
    const deadline = Date.now() + 75_000;
    while (!ready && Date.now() < deadline) {
      const responses = await Promise.all([shopBackendPort, catalogBackendPort].map((port) =>
        fetch(`http://127.0.0.1:${port}/api/v1/commerce/health/ready`, { signal: AbortSignal.timeout(2_000) }).catch(() => null)));
      ready = responses.every((response) => response?.ok);
      if (!ready) await new Promise((next) => setTimeout(next, 300));
    }
    if (!ready) throw new Error("ComElect did not start in both fixture configurations.");
    await Promise.race([lifetime, ...apps.map(({ exit }) => exit.then(() => { throw new Error("A test application exited early."); }))]);
  } finally {
    for (const { child } of apps) child.kill("SIGTERM");
    await Promise.allSettled(apps.map(({ exit }) => exit));
    control.closeAllConnections();
    for (const proxy of frontends) proxy.closeAllConnections();
    await Promise.all([
      smtp.stop(),
      ...frontends.map((proxy) => new Promise<void>((done) => proxy.close(() => done()))),
      new Promise<void>((done) => control.close(() => done())),
      new Promise<void>((done) => stripeTLS.close(() => done())),
    ]);
  }
} finally {
  try {
    if (databaseCreated) await db.query(`DROP DATABASE "${database}" WITH (FORCE)`);
  } finally {
    await db.end();
    await rm(cwd, { recursive: true, force: true });
  }
}
