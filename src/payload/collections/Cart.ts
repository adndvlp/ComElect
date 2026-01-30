import { CollectionConfig } from "payload";

export const Cart: CollectionConfig = {
  slug: "cart",
  admin: {
    useAsTitle: "id",
    hidden: true, // No mostrar en el admin panel
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false;
      return {
        user: {
          equals: user.id,
        },
      };
    },
    create: ({ req: { user } }) => !!user,
    update: ({ req: { user } }) => {
      if (!user) return false;
      return {
        user: {
          equals: user.id,
        },
      };
    },
    delete: ({ req: { user } }) => {
      if (!user) return false;
      return {
        user: {
          equals: user.id,
        },
      };
    },
  },
  fields: [
    {
      name: "user",
      type: "relationship",
      relationTo: "users",
      required: true,
      unique: true,
      index: true,
    },
    {
      name: "items",
      type: "array",
      required: false,
      fields: [
        {
          name: "product",
          type: "relationship",
          relationTo: "products",
          required: true,
        },
        {
          name: "quantity",
          type: "number",
          required: true,
          min: 1,
          defaultValue: 1,
        },
        {
          name: "size",
          type: "text",
        },
        {
          name: "personalization",
          type: "group",
          fields: [
            {
              name: "type",
              type: "select",
              options: [
                { label: "Estándar", value: "standard" },
                { label: "Oficial", value: "official" },
              ],
            },
            { name: "name", type: "text" },
            { name: "number", type: "text" },
            { name: "price", type: "number" },
          ],
        },
      ],
    },
    {
      name: "updatedAt",
      type: "date",
      admin: {
        readOnly: true,
      },
      hooks: {
        beforeChange: [
          () => {
            return new Date();
          },
        ],
      },
    },
  ],
};
