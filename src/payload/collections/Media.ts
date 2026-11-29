import { APIError, type CollectionConfig } from "payload";
import sharp from "sharp";
import convert from "heic-convert";
import { isAdmin, isStaff } from "../access";
import { mediaFileURL, validMediaFilename } from "../storage/media-path";

const imageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic", "image/heif"];

function fileURL(filename: unknown, publicBase?: string) {
  return validMediaFilename(filename) ? mediaFileURL(filename, publicBase) : null;
}

export function mediaCollection(directory?: string, publicBase?: string): CollectionConfig {
  return {
    slug: "media",
    labels: {
      singular: "Archivo",
      plural: "Archivos",
    },
    upload: {
      ...(directory && { staticDir: directory }),
      imageSizes: [
        {
          name: "thumbnail",
          width: 400,
          height: 300,
          position: "centre",
        },
        {
          name: "card",
          width: 768,
          height: 1024,
          position: "centre",
        },
        {
          name: "tablet",
          width: 1024,
          height: undefined,
          position: "centre",
        },
      ],
      adminThumbnail: "thumbnail",
      mimeTypes: imageTypes,
    },
    hooks: {
      beforeOperation: [async ({ args, operation, req }) => {
        const file = req.file;
        if ((operation !== "create" && operation !== "update") || !file
          || (!args.overrideAccess && !isStaff({ req })) || file.data.length > 5_000_000
          || !["image/heic", "image/heif"].includes(file.mimetype)) return args;
        const header = file.data.subarray(4, 32).toString("ascii");
        if (!header.startsWith("ftyp") || !/heic|heix|hevc|hevx|mif1/.test(header)) return args;
        try {
          const data = Buffer.from(await convert({ buffer: file.data, format: "JPEG", quality: 0.9 }));
          req.file = { ...file, data, size: data.length, mimetype: "image/jpeg", name: file.name.replace(/\.[^.]+$/, "") + ".jpg" };
        } catch {
          // Preserve a valid original when the image cannot be converted.
        }
        return args;
      }],
      afterRead: [({ doc }) => ({
        ...doc, url: fileURL(doc.filename, publicBase),
        thumbnailURL: fileURL(doc.sizes?.thumbnail?.filename ?? doc.filename, publicBase),
        ...(doc.sizes && { sizes: Object.fromEntries(
          Object.entries(doc.sizes as Record<string, { filename?: string | null } | null>).map(([key, size]) =>
            [key, size ? { ...size, url: fileURL(size.filename, publicBase) } : size],
          ),
        ) }),
      })],
      beforeValidate: [async ({ data, req }) => {
        const file = req.file;
        if (!file) return data;
        const mime = file.mimetype;
        if (!imageTypes.includes(mime) || file.data.length > 5_000_000) {
          throw new APIError("El archivo de imagen no es compatible.", 415);
        }
        let realFormat: string | undefined;
        if (mime === "image/heic" || mime === "image/heif") {
          const header = file.data.subarray(4, 32).toString("ascii");
          if (header.startsWith("ftyp") && /heic|heix|hevc|hevx|mif1/.test(header)) realFormat = mime;
        } else {
          const metadata = await sharp(file.data).metadata().catch(() => undefined);
          realFormat = metadata?.format === "heif" && metadata.compression === "av1"
            ? "image/avif" : `image/${metadata?.format}`;
        }
        if (mime !== realFormat) throw new APIError("El contenido no coincide con el formato de imagen.", 415);
        return data;
      }],
    },
    access: {
      read: ({ isReadingStaticFile }) => isReadingStaticFile ? { id: { exists: true } } : true,
      create: isStaff,
      update: isStaff,
      delete: isAdmin,
      admin: isStaff,
    },
    fields: [
      {
        name: "alt",
        label: "Texto Alternativo",
        type: "text",
        required: true,
      },
    ],
  };
}
