import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import type { Adapter } from "@payloadcms/plugin-cloud-storage/types";
import type { CollectionConfig, PayloadRequest } from "payload";
import convert from "heic-convert";

function getKey(filename: string, prefix?: string) {
  return prefix ? `${prefix}/${filename}` : filename;
}

// Función para convertir HEIC/HEIF a JPEG
async function convertToJPEG(
  buffer: Buffer,
  filename: string,
  mimeType: string,
): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
  const ext = filename.toLowerCase().split(".").pop();

  // Si es HEIC o HEIF, convertir a JPEG
  if (
    ext === "heic" ||
    ext === "heif" ||
    mimeType.includes("heic") ||
    mimeType.includes("heif")
  ) {
    try {
      const outputBuffer = await convert({
        buffer: buffer,
        format: "JPEG",
        quality: 0.9,
      });

      const newFilename = filename.replace(/\.(heic|heif)$/i, ".jpg");

      return {
        buffer: Buffer.from(outputBuffer),
        filename: newFilename,
        mimeType: "image/jpeg",
      };
    } catch (error) {
      console.error("Error converting HEIC to JPEG:", error);
      // Si falla la conversión, devolver el original
      return { buffer, filename, mimeType };
    }
  }

  // Para otros formatos, devolver sin cambios
  return { buffer, filename, mimeType };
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
      // Convertir HEIC/HEIF a JPEG si es necesario
      const converted = await convertToJPEG(
        file.buffer,
        file.filename,
        file.mimeType,
      );

      const filename = converted.filename;
      const prefix = (data && (data as any).prefix) as string | undefined;
      const key = getKey(filename, prefix);
      const contentType = converted.mimeType;

      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: converted.buffer,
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
