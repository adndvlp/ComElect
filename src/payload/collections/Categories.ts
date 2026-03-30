import { CollectionConfig } from "payload";
import { isAdmin } from "../access";

export const Categories: CollectionConfig = {
  slug: "categories",
  labels: {
    singular: "Categoría",
    plural: "Categorías",
  },
  admin: {
    useAsTitle: "name",
  },
  access: {
    read: () => true,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
    admin: ({ req: { user } }) => !!user && user.role === "admin",
  },
  fields: [
    {
      name: "name",
      label: "Nombre",
      type: "text",
      required: true,
      admin: {
        description:
          "Nombre de la categoría (ej: Real Madrid, Barcelona, Selecciones)",
      },
    },
    {
      name: "slug",
      label: "Slug (URL)",
      type: "text",
      required: true,
      unique: true,
      admin: {
        description: "URL amigable (se genera automáticamente del nombre)",
      },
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
      label: "Descripción",
      type: "textarea",
      admin: {
        description: "Descripción opcional de la categoría",
      },
    },
  ],
};
