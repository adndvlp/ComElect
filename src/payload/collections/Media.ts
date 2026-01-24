import { CollectionConfig } from "payload";
import { isAdminOrEditor } from "../access";
import { v2 as cloudinary } from "cloudinary";
import path from "path";
import fs from "fs";

// Configurar Cloudinary
if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export const Media: CollectionConfig = {
  slug: "media",
  upload: true,
  access: {
    read: () => true,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
    admin: ({ req: { user } }) =>
      !!user && (user.role === "admin" || user.role === "editor"),
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
    },
    {
      name: "cloudinaryUrl",
      type: "text",
      admin: {
        hidden: true,
      },
    },
  ],
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        // Solo procesar si es creación con archivo
        if (req.file && process.env.CLOUDINARY_CLOUD_NAME) {
          try {
            const filePath = req.file.tempFilePath || req.file.filepath;

            if (!filePath) {
              console.error("No file path found");
              return data;
            }

            // Subir a Cloudinary
            const result = await cloudinary.uploader.upload(filePath, {
              folder: "mrv-media",
              resource_type: "auto",
              public_id: path.parse(req.file.name || "").name,
            });

            // Guardar URL de Cloudinary
            data.cloudinaryUrl = result.secure_url;
            data.url = result.secure_url;

            // Limpiar archivo temporal si existe
            if (filePath && fs.existsSync(filePath)) {
              fs.unlinkSync(filePath);
            }

            return data;
          } catch (error) {
            console.error("Error uploading to Cloudinary:", error);
            return data;
          }
        }

        return data;
      },
    ],
    afterRead: [
      async ({ doc }) => {
        // Siempre devolver la URL de Cloudinary si existe
        if (doc.cloudinaryUrl) {
          doc.url = doc.cloudinaryUrl;
        }
        return doc;
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        // Eliminar de Cloudinary cuando se borra
        if (process.env.CLOUDINARY_CLOUD_NAME && doc.filename) {
          try {
            await cloudinary.uploader.destroy(doc.filename);
          } catch (error) {
            console.error("Error deleting from Cloudinary:", error);
          }
        }
      },
    ],
  },
};
