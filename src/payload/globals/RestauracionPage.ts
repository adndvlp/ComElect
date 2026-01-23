import type { GlobalConfig } from "payload";

export const RestauracionPage: GlobalConfig = {
  slug: "restauracion-page",
  label: "Página de Restauración",
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "transformationGallery",
      label: "Galería de Transformaciones (Antes & Después)",
      type: "array",
      fields: [
        {
          name: "beforeImage",
          label: "Imagen ANTES",
          type: "upload",
          relationTo: "media",
          required: true,
        },
        {
          name: "afterImage",
          label: "Imagen DESPUÉS",
          type: "upload",
          relationTo: "media",
          required: true,
        },
        {
          name: "title",
          label: "Título (opcional)",
          type: "text",
        },
        {
          name: "description",
          label: "Descripción (opcional)",
          type: "textarea",
        },
      ],
    },
  ],
};
