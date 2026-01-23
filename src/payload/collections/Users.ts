import { CollectionConfig } from "payload";

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    useAPIKey: true,
  },
  admin: {
    useAsTitle: "email",
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "firstName",
      type: "text",
      required: true,
    },
    {
      name: "lastName",
      type: "text",
      required: true,
    },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "customer",
      options: [
        { label: "Admin", value: "admin" },
        { label: "Editor", value: "editor" },
        { label: "Customer", value: "customer" },
      ],
    },
    {
      name: "stripeCustomerId",
      type: "text",
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "addresses",
      type: "array",
      fields: [
        {
          name: "street",
          type: "text",
        },
        {
          name: "city",
          type: "text",
        },
        {
          name: "state",
          type: "text",
        },
        {
          name: "zipCode",
          type: "text",
        },
        {
          name: "country",
          type: "text",
        },
        {
          name: "isDefault",
          type: "checkbox",
          defaultValue: false,
        },
      ],
    },
  ],
};
