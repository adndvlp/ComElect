import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { Adapter } from "@payloadcms/plugin-cloud-storage/types";
import type { S3Storage } from "@/src/config/runtime";
import { validMediaFilename } from "./media-path";

const inline = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic", "image/heif"]);

function mediaHeaders(type?: string) {
  const readable = type && inline.has(type);
  return new Headers({
    "Content-Type": readable ? type : "application/octet-stream",
    "Content-Disposition": readable ? "inline" : "attachment",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=300",
  });
}

export function s3Adapter(config: S3Storage): Adapter {
  const { bucket, region, endpoint, forcePathStyle, credentials } = config;
  const client = new S3Client({
    region, endpoint, forcePathStyle, credentials, maxAttempts: 2,
    requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
  });

  return () => ({
    name: "s3-compatible",
    async handleUpload({ file }) {
      if (!validMediaFilename(file.filename)) throw new Error("Invalid media filename");
      await client.send(new PutObjectCommand({
        Bucket: bucket, Key: file.filename, Body: file.buffer, ContentLength: file.buffer.length,
        ContentType: file.mimeType,
      }));
    },
    async handleDelete({ filename }) {
      if (!validMediaFilename(filename)) throw new Error("Invalid media filename");
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: filename }));
    },
    async staticHandler(req, { doc, params: { filename } }) {
      if (!doc || !validMediaFilename(filename)) return new Response(null, { status: 404 });
      const range = req.headers.get("range");
      if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return new Response(null, { status: 416 });
      try {
        const object = await client.send(new GetObjectCommand({
          Bucket: bucket, Key: filename, Range: range ?? undefined,
          IfNoneMatch: req.headers.get("if-none-match") ?? undefined,
        }), { abortSignal: AbortSignal.timeout(15_000) });
        if (!object.Body) return new Response(null, { status: 502 });
        const headers = mediaHeaders(object.ContentType);
        headers.set("Accept-Ranges", object.AcceptRanges ?? "bytes");
        if (object.ContentLength != null) headers.set("Content-Length", String(object.ContentLength));
        if (object.ContentRange) headers.set("Content-Range", object.ContentRange);
        if (object.ETag) headers.set("ETag", object.ETag);
        if (object.LastModified) headers.set("Last-Modified", object.LastModified.toUTCString());
        return new Response(object.Body.transformToWebStream(), { headers, status: object.ContentRange ? 206 : 200 });
      } catch (error) {
        const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
        if (status === 304 || status === 404 || status === 416) return new Response(null, { status });
        return new Response(null, { status: 502 });
      }
    },
  });
}
