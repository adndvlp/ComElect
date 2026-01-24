import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import type { Adapter } from "@payloadcms/plugin-cloud-storage/types";
import type { CollectionConfig, PayloadRequest } from "payload";

function getKey(filename: string, prefix?: string) {
  return prefix ? `${prefix}/${filename}` : filename;
}

export function r2Adapter(): Adapter {
  const endpoint = process.env.R2_ENDPOINT as string;
  const bucket = process.env.R2_BUCKET as string;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID as string;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY as string;

  const client = new S3Client({
    endpoint,
    region: "auto",
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });

  return ({ collection }) => ({
    name: "cloudflare-r2",

    async handleUpload({ file, data, clientUploadContext }) {
      const filename = file.filename;
      const prefix = (data && (data as any).prefix) as string | undefined;
      const key = getKey(filename, prefix);

      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimeType,
        }),
      );

      return {
        filename,
      } as any;
    },

    async handleDelete({ filename, doc }) {
      const key = getKey(filename, doc?.prefix as string | undefined);
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
    },

    generateURL({ filename, prefix }) {
      const host = process.env.NEXT_PUBLIC_MEDIA_HOSTNAME as string | undefined;
      if (host) {
        // Public Buckets: https://pub-<accountid>.r2.dev/<bucket>/<key>
        return `https://${host}/${bucket}/${getKey(filename, prefix)}`;
      }
      // Fallback to S3 endpoint-style URL
      return `${endpoint.replace(/\/$/, "")}/${bucket}/${getKey(filename, prefix)}`;
    },

    async staticHandler(
      _req: PayloadRequest,
      args: { params: { collection: string; filename: string } },
    ) {
      const host = process.env.NEXT_PUBLIC_MEDIA_HOSTNAME as string | undefined;
      const url = host
        ? `https://${host}/${bucket}/${args.params.filename}`
        : `${endpoint.replace(/\/$/, "")}/${bucket}/${args.params.filename}`;
      return new Response(null, { status: 302, headers: { Location: url } });
    },
  });
}
