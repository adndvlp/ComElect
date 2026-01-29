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

  // Función para obtener el Content-Type correcto
  function getContentType(mimeType: string, filename: string): string {
    // Si el mimeType ya es correcto, usarlo
    if (mimeType && !mimeType.includes("octet-stream")) {
      return mimeType;
    }
    
    // Detectar por extensión de archivo
    const ext = filename.toLowerCase().split(".").pop();
    const mimeTypes: Record<string, string> = {
      heic: "image/heic",
      heif: "image/heif",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
      svg: "image/svg+xml",
      pdf: "application/pdf",
    };
    
    return mimeTypes[ext || ""] || mimeType || "application/octet-stream";
  }

  return ({ collection }) => ({
    name: "cloudflare-r2",

    async handleUpload({ file, data, clientUploadContext }) {
      const filename = file.filename;
      const prefix = (data && (data as any).prefix) as string | undefined;
      const key = getKey(filename, prefix);
      
      const contentType = getContentType(file.mimeType, filename);

      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: file.buffer,
          ContentType: contentType,
          // IMPORTANTE: Esto hace que el navegador muestre la imagen en lugar de descargarla
          ContentDisposition: "inline",
          // Configuración adicional para cacheo
          CacheControl: "public, max-age=31536000, immutable",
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
        // Public Buckets: https://pub-<accountid>.r2.dev/<key>
        return `https://${host}/${getKey(filename, prefix)}`;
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
        ? `https://${host}/${args.params.filename}`
        : `${endpoint.replace(/\/$/, "")}/${bucket}/${args.params.filename}`;
      return new Response(null, { status: 302, headers: { Location: url } });
    },
  });
}
