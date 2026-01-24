import { CollectionConfig } from "payload";
import { isAdmin, isAdminOrEditor, isAdminOrSelf } from "../access";

const isAdminOrEditorForHidden = ({ user }: any) => {
  if (!user) return true; // Hide for non-authenticated
  return user.role === "customer"; // Hide for customers
};

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    useAPIKey: true,
  },
  admin: {
    useAsTitle: "email",
    // Solo admins y editores pueden ver esta colección en el admin
    hidden: isAdminOrEditorForHidden,
  },
  access: {
    // Crear: cualquiera puede crear cuenta (registro público)
    create: () => true,

    // Leer: usuarios pueden leer su propia info, admins/editores pueden leer todo
    read: ({ req: { user } }) => {
      if (!user) return false;
      if (user.role === "admin" || user.role === "editor") return true;
      // Los customers solo pueden leer su propia información
      return {
        id: {
          equals: user.id,
        },
      };
    },

    // Actualizar: usuarios pueden actualizar su propia info, admins pueden actualizar todo
    update: isAdminOrSelf,

    // Eliminar: solo admins
    delete: isAdmin,

    // Admin panel: solo admins y editores
    admin: ({ req: { user } }) =>
      !!user && (user.role === "admin" || user.role === "editor"),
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
