import { APIError, type CollectionConfig } from "payload";
import sharp from "sharp";
import { isAdmin, isStaff } from "../access";

const imageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic", "image/heif"];

export const Media: CollectionConfig = {
  slug: "media",
  labels: {
    singular: "Archivo",
    plural: "Archivos",
  },
  upload: {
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
    read: () => true,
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
