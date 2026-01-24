import { CollectionConfig } from "payload";
import { isAdminOrEditor } from "../access";

export const Categories: CollectionConfig = {
  slug: "categories",
  admin: {
    useAsTitle: "name",
  },
  access: {
    read: () => true, // Todos pueden leer categorías
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
    admin: ({ req: { user } }) =>
      !!user && (user.role === "admin" || user.role === "editor"),
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      hooks: {
        beforeValidate: [
          ({ value, data }) => {
            if (!value && data?.name) {
              return data.name
                .toLowerCase()
                .replace(/ /g, "-")
                .replace(/[^\w-]+/g, "");
            }
            return value;
          },
        ],
      },
    },
    {
      name: "description",
      type: "textarea",
    },
    {
      name: "type",
      type: "select",
      required: true,
      defaultValue: "general",
      options: [
        { label: "General", value: "general" },
        { label: "Selecciones", value: "selecciones" },
        { label: "Clubes de Europa", value: "clubes-europa" },
        { label: "Clubes de América", value: "clubes-america" },
        { label: "Jugadores", value: "jugadores" },
        { label: "Por Época", value: "epoca" },
        { label: "Por Liga", value: "liga" },
      ],
      admin: {
        position: "sidebar",
        description: "Tipo de categoría para filtros",
      },
    },
    {
      name: "image",
      type: "upload",
      relationTo: "media",
    },
    {
      name: "parent",
      type: "relationship",
      relationTo: "categories",
      hasMany: false,
      admin: {
        description: "Categoría padre (para subcategorías)",
      },
    },
    {
      name: "order",
      type: "number",
      defaultValue: 0,
      admin: {
        description: "Orden de visualización",
      },
    },
  ],
};
