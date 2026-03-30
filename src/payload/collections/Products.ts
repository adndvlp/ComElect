import { CollectionConfig } from "payload";
import { syncStripeProduct } from "../hooks/syncStripeProduct";
import { isAdmin } from "../access";

export const Products: CollectionConfig = {
  slug: "products",
  labels: {
    singular: "Producto",
    plural: "Productos",
  },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "price", "stock", "isActive"],
  },
  access: {
    read: () => true,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
    admin: ({ req: { user } }) => !!user && user.role === "admin",
  },
  hooks: {
    afterChange: [syncStripeProduct],
  },
  fields: [
    {
      name: "title",
      label: "Nombre del Producto",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      label: "Slug (URL)",
      type: "text",
      required: true,
      unique: true,
      admin: {
        position: "sidebar",
      },
      hooks: {
        beforeValidate: [
          ({ value, data }) => {
            if (!value && data?.title) {
              return data.title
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
      type: "richText",
      required: true,
    },
    {
      name: "price",
      label: "Precio",
      type: "number",
      required: true,
      min: 0,
    },
    {
      name: "compareAtPrice",
      label: "Precio Anterior",
      type: "number",
      min: 0,
      admin: {
        description: "Precio antes del descuento",
      },
    },
    {
      name: "images",
      label: "Imágenes",
      type: "array",
      required: true,
      minRows: 1,
      maxRows: 10,
      fields: [
        {
          name: "image",
          label: "Imagen",
          type: "upload",
          relationTo: "media",
          required: true,
        },
      ],
    },
    {
      name: "category",
      label: "Categoría",
      type: "relationship",
      relationTo: "categories",
      hasMany: false,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "stock",
      label: "Stock",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "sizes",
      label: "Tallas",
      type: "array",
      admin: {
        description: "Tallas disponibles",
      },
      fields: [
        {
          name: "size",
          label: "Talla",
          type: "text",
          required: true,
        },
      ],
    },
    {
      name: "team",
      label: "Equipo",
      type: "text",
      admin: {
        description: "Equipo del jersey (ej: Real Madrid, FC Barcelona)",
      },
    },
    {
      name: "allowsPersonalization",
      label: "Permite Personalización",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Permite personalización de nombre y número",
      },
    },
    {
      name: "personalizationStandardPrice",
      label: "Precio Personalización Estándar",
      type: "number",
      min: 0,
      defaultValue: 0,
      admin: {
        condition: (data) => data.allowsPersonalization,
        description: "Costo adicional por personalización estándar",
      },
    },
    {
      name: "personalizationOfficialPrice",
      label: "Precio Personalización Oficial",
      type: "number",
      min: 0,
      defaultValue: 0,
      admin: {
        condition: (data) => data.allowsPersonalization,
        description: "Costo adicional por personalización oficial",
      },
    },
    {
      name: "isRestored",
      label: "Restaurado",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Marca si el jersey ha sido restaurado",
      },
    },
    {
      name: "isFeatured",
      label: "Destacado",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Aparece en el showcase principal",
      },
    },
    {
      name: "isBestseller",
      label: "Más Vendido",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Producto más vendido",
      },
    },
    {
      name: "sortOrder",
      label: "Orden de Aparición",
      type: "number",
      defaultValue: 0,
      admin: {
        position: "sidebar",
        description: "Orden de aparición (menor primero)",
      },
    },
    {
      name: "isActive",
      label: "Activo",
      type: "checkbox",
      defaultValue: true,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "stripeProductId",
      label: "ID Producto Stripe",
      type: "text",
      admin: {
        position: "sidebar",
        description: "ID del producto en Stripe",
        readOnly: true,
      },
    },
    {
      name: "stripePriceId",
      label: "ID Precio Stripe",
      type: "text",
      admin: {
        position: "sidebar",
        description: "ID del precio en Stripe",
        readOnly: true,
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "SEO",
          fields: [
            {
              name: "seo",
              label: "SEO",
              type: "group",
              fields: [
                {
                  name: "title",
                  label: "Título SEO",
                  type: "text",
                  admin: {
                    description: "Máximo 60 caracteres",
                  },
                },
                {
                  name: "description",
                  label: "Descripción SEO",
                  type: "textarea",
                  admin: {
                    description: "Máximo 160 caracteres",
                  },
                },
                {
                  name: "keywords",
                  label: "Palabras Clave",
                  type: "text",
                  hasMany: true,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
  hooks: {
    afterChange: [syncStripeProduct],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      admin: {
        position: "sidebar",
      },
      hooks: {
        beforeValidate: [
          ({ value, data }) => {
            if (!value && data?.title) {
              return data.title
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
      type: "richText",
      required: true,
    },
    {
      name: "price",
      type: "number",
      required: true,
      min: 0,
    },
    {
      name: "compareAtPrice",
      type: "number",
      min: 0,
      admin: {
        description: "Precio antes del descuento",
      },
    },
    {
      name: "images",
      type: "array",
      required: true,
      minRows: 1,
      maxRows: 10,
      fields: [
        {
          name: "image",
          type: "upload",
          relationTo: "media",
          required: true,
        },
      ],
    },
    {
      name: "category",
      type: "relationship",
      relationTo: "categories",
      hasMany: false,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "stock",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "sizes",
      type: "array",
      admin: {
        description: "Tallas disponibles",
      },
      fields: [
        {
          name: "size",
          type: "text",
          required: true,
        },
      ],
    },
    {
      name: "team",
      type: "text",
      admin: {
        description: "Equipo del jersey (ej: Real Madrid, FC Barcelona)",
      },
    },
    {
      name: "allowsPersonalization",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Permite personalización de nombre y número",
      },
    },
    {
      name: "personalizationStandardPrice",
      type: "number",
      min: 0,
      defaultValue: 0,
      admin: {
        condition: (data) => data.allowsPersonalization,
        description: "Costo adicional por personalización estándar",
      },
    },
    {
      name: "personalizationOfficialPrice",
      type: "number",
      min: 0,
      defaultValue: 0,
      admin: {
        condition: (data) => data.allowsPersonalization,
        description: "Costo adicional por personalización oficial",
      },
    },
    {
      name: "isRestored",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Marca si el jersey ha sido restaurado",
      },
    },
    {
      name: "isFeatured",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Aparece en el showcase principal",
      },
    },
    {
      name: "isBestseller",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description: "Producto más vendido",
      },
    },
    {
      name: "sortOrder",
      type: "number",
      defaultValue: 0,
      admin: {
        position: "sidebar",
        description: "Orden de aparición (menor primero)",
      },
    },
    {
      name: "isActive",
      type: "checkbox",
      defaultValue: true,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "stripeProductId",
      type: "text",
      admin: {
        position: "sidebar",
        description: "ID del producto en Stripe",
        readOnly: true,
      },
    },
    {
      name: "stripePriceId",
      type: "text",
      admin: {
        position: "sidebar",
        description: "ID del precio en Stripe",
        readOnly: true,
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "SEO",
          fields: [
            {
              name: "seo",
              type: "group",
              fields: [
                {
                  name: "title",
                  type: "text",
                  admin: {
                    description: "Máximo 60 caracteres",
                  },
                },
                {
                  name: "description",
                  type: "textarea",
                  admin: {
                    description: "Máximo 160 caracteres",
                  },
                },
                {
                  name: "keywords",
                  type: "text",
                  hasMany: true,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
