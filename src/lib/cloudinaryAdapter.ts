import { v2 as cloudinary } from "cloudinary";
import { Readable } from "stream";

interface CloudinaryAdapterArgs {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder?: string;
}

export const cloudinaryAdapter = ({
  cloudName,
  apiKey,
  apiSecret,
  folder = "media",
}: CloudinaryAdapterArgs) => {
  // Configurar Cloudinary
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });

  return {
    name: "cloudinary",

    handleUpload: async ({ data, file }: any) => {
      try {
        // Convertir buffer a stream
        const stream = Readable.from(data.buffer);

        // Subir a Cloudinary
        return new Promise((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder: folder,
              public_id: file.filename,
              resource_type: "auto",
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            },
          );

          stream.pipe(uploadStream);
        });
      } catch (error) {
        console.error("Error uploading to Cloudinary:", error);
        throw error;
      }
    },

    handleDelete: async ({ filename }: any) => {
      try {
        const publicId = `${folder}/${filename}`;
        await cloudinary.uploader.destroy(publicId);
      } catch (error) {
        console.error("Error deleting from Cloudinary:", error);
        throw error;
      }
    },

    generateURL: ({ filename }: any) => {
      return cloudinary.url(`${folder}/${filename}`, {
        secure: true,
      });
    },
  };
};
