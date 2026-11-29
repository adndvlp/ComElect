// @vitest-environment node
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { S3Client, CreateBucketCommand, GetObjectCommand, PutObjectCommand, DeleteObjectCommand, DeleteBucketCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { s3Fixture, testS3Credentials } from "./s3-fixture";

const database = process.env.COMMERCE_TEST_DATABASE;
const externalEndpoint = process.env.COMMERCE_TEST_S3_ENDPOINT;
const useS3 = !!externalEndpoint || process.env.COMMERCE_TEST_STORAGE_DRIVER === "s3";
const origin = "http://localhost:3000";

describe.skipIf(!database)(`${useS3 ? "S3" : "local"} media with Payload and PostgreSQL`, () => {
  it("serves only registered media through the same-origin file route", async () => {
    const url = new URL(database!);
    if (url.hostname !== "127.0.0.1" || !/^\/comelect_(ci|f3\w*)$/.test(url.pathname)) {
      throw new Error("Media integration requires a dedicated loopback database.");
    }
    const dir = await mkdtemp(join(tmpdir(), "comelect-test-media-"));
    const bucket = "comelect-" + randomUUID();
    const credentials = {
      accessKeyId: process.env.COMMERCE_TEST_S3_KEY ?? testS3Credentials.accessKeyId,
      secretAccessKey: process.env.COMMERCE_TEST_S3_SECRET ?? testS3Credentials.secretAccessKey,
    };
    let s3: S3Client | undefined;
    let fixture: Awaited<ReturnType<typeof s3Fixture>> | undefined;
    let s3Directory: string | undefined;
    let storedKeys: string[] = [];
    try {
      let endpoint = externalEndpoint;
      if (useS3 && !endpoint) {
        s3Directory = await mkdtemp(join(dir, "bucket-"));
        fixture = await s3Fixture(s3Directory);
        endpoint = fixture.endpoint;
      }
      vi.stubEnv("DATABASE_URI", database);
      vi.stubEnv("PAYLOAD_SECRET", "comelect-test-media-secret-is-only-a-fixture");
      vi.stubEnv("APP_URL", origin);
      vi.stubEnv("MEDIA_PATH", dir);
      vi.stubEnv("MEDIA_PUBLIC_URL", "");
      vi.stubEnv("PAYMENT_PROVIDER", "none");
      vi.stubEnv("SMTP_URL", "");
      vi.stubEnv("MAIL_FROM", "");
      vi.stubEnv("STORAGE_DRIVER", endpoint ? "s3" : "local");
      if (endpoint) {
        if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(endpoint)) throw new Error("A loopback S3 fixture is required.");
        vi.stubEnv("S3_ENDPOINT", endpoint);
        vi.stubEnv("S3_REGION", "us-east-1");
        vi.stubEnv("S3_BUCKET", bucket);
        vi.stubEnv("S3_FORCE_PATH_STYLE", "true");
        vi.stubEnv("S3_ACCESS_KEY_ID", credentials.accessKeyId);
        vi.stubEnv("S3_SECRET_ACCESS_KEY", credentials.secretAccessKey);
        s3 = new S3Client({
          endpoint, region: "us-east-1", forcePathStyle: true, credentials,
          requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
        });
        await s3.send(new CreateBucketCommand({ Bucket: bucket }));
      }
      const [{ default: config }, { getPayload, handleEndpoints }, readiness, liveness] = await Promise.all([
        import("../payload.config"), import("payload"), import("../app/(frontend)/api/v1/commerce/health/ready/route"),
        import("../app/(frontend)/api/v1/commerce/health/live/route"),
      ]);
      const payload = await getPayload({ config });
      try {
        expect((await readiness.GET()).status).toBe(200);
        const unavailable = new URL(url);
        unavailable.pathname = "/comelect_unavailable_" + randomUUID().replaceAll("-", "");
        vi.stubEnv("DATABASE_URI", unavailable.href);
        const notReady = await readiness.GET();
        expect(notReady.status).toBe(503);
        expect(await notReady.json()).toEqual({ status: "unavailable" });
        expect(await liveness.GET().json()).toEqual({ status: "ok" });
        vi.stubEnv("DATABASE_URI", database);
        const image = await sharp({
          create: { width: 820, height: 800, channels: 3, background: "#21ba78" },
        }).png().toBuffer();
        const name = randomUUID() + ".png";
        const post = new FormData();
        post.set("_payload", JSON.stringify({ alt: "Unauthorized fixture" }));
        post.set("file", new File([new Uint8Array(image)], name, { type: "image/png" }));
        expect((await handleEndpoints({ config, request: new Request(origin + "/api/media", { method: "POST", body: post }) })).status).toBe(403);

        await expect(payload.create({
          collection: "media", overrideAccess: true, data: { alt: "Invalid image" },
          file: { data: Buffer.from("not a PNG"), mimetype: "image/png", name: "bad.png", size: 9 },
        })).rejects.toMatchObject({ status: 400 });

        const uploaded = await payload.create({
          collection: "media", overrideAccess: true, file: { data: image, mimetype: "image/png", name, size: image.length },
          data: { alt: "Synthetic image" },
        });
        storedKeys = [uploaded.filename!, ...Object.values(uploaded.sizes ?? {}).map((file) => file?.filename)]
          .filter((key): key is string => !!key);
        expect(uploaded.url).toBe("/api/media/file/" + name);
        expect(uploaded.sizes?.thumbnail?.url).toMatch(/^\/api\/media\/file\//);
        const file = (path: string, headers?: HeadersInit) =>
          handleEndpoints({ config, request: new Request(origin + path, { headers }) });
        const served = await file(uploaded.url!);
        expect(served.status).toBe(200);
        expect(served.headers.get("content-type")).toBe("image/png");
        expect(Buffer.from(await served.arrayBuffer()).subarray(0, 8)).toEqual(image.subarray(0, 8));
        const bytes = await file(uploaded.url!, { Range: "bytes=0-7" });
        expect(bytes.status).toBe(206);
        expect(Buffer.from(await bytes.arrayBuffer())).toEqual(image.subarray(0, 8));
        expect((await file(uploaded.sizes!.thumbnail!.url!)).status).toBe(200);

        if (s3) {
          expect(existsSync(join(dir, name))).toBe(false);
          const object = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: name }));
          expect((await object.Body!.transformToByteArray()).length).toBeGreaterThan(8);
          const unrelated = "unregistered.png";
          storedKeys.push(unrelated);
          await s3.send(new PutObjectCommand({ Bucket: bucket, Key: unrelated, Body: image }));
          expect((await file("/api/media/file/" + unrelated)).status).toBe(403);
          if (fixture && s3Directory) {
            const { port } = fixture;
            await fixture.stop();
            fixture = undefined;
            expect((await file(uploaded.url!)).status).toBe(502);
            fixture = await s3Fixture(s3Directory, port);
            const recovered = await file(uploaded.url!);
            expect(recovered.status).toBe(200);
            expect(Buffer.from(await recovered.arrayBuffer()).subarray(0, 8)).toEqual(image.subarray(0, 8));
          }
        } else {
          expect(existsSync(join(dir, name))).toBe(true);
          await writeFile(join(dir, "unregistered.png"), image);
          expect((await file("/api/media/file/unregistered.png")).status).toBe(403);
        }
        await payload.delete({ collection: "media", id: uploaded.id, overrideAccess: true });
        expect((await file(uploaded.url!)).status).toBe(403);
        if (s3) await expect(s3.send(new GetObjectCommand({ Bucket: bucket, Key: name }))).rejects.toThrow();
        else expect(existsSync(join(dir, name))).toBe(false);
      } finally {
        await payload.destroy();
      }
    } finally {
      if (s3) {
        await Promise.all(storedKeys.map((Key) => s3!.send(new DeleteObjectCommand({ Bucket: bucket, Key })).catch(() => {})));
        await s3.send(new DeleteBucketCommand({ Bucket: bucket })).catch(() => {});
        s3.destroy();
      }
      await fixture?.stop();
      await rm(dir, { recursive: true, force: true });
      vi.unstubAllEnvs();
    }
  }, 60_000);
});
