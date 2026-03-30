import { CollectionConfig } from "payload";
import { isAdmin, isAdminOrSelf } from "../access";

export const Users: CollectionConfig = {
  slug: "users",
  labels: {
    singular: "Usuario",
    plural: "Usuarios",
  },
  auth: {
    useAPIKey: true,
  },
  admin: {
    useAsTitle: "email",
    hidden: ({ user }: any) => !user || user.role !== "admin",
  },
  access: {
    // Crear: cualquiera puede registrarse
    create: () => true,
    // Leer: el admin ve todo, los clientes solo su propia info
    read: ({ req: { user } }) => {
      if (!user) return false;
      if (user.role === "admin") return true;
      return {
        id: {
          equals: user.id,
        },
      };
    },
    // Actualizar: cada quien su cuenta, admin puede todo
    update: isAdminOrSelf,
    // Eliminar: solo admin
    delete: isAdmin,
    // Panel admin: solo admin
    admin: ({ req: { user } }) => !!user && user.role === "admin",
  },
  fields: [
    {
      name: "firstName",
      label: "Nombre",
      type: "text",
      required: true,
    },
    {
      name: "lastName",
      label: "Apellido",
      type: "text",
      required: true,
    },
    {
      name: "role",
      label: "Rol",
      type: "select",
      required: true,
      defaultValue: "customer",
      options: [
        { label: "Administrador", value: "admin" },
        { label: "Cliente", value: "customer" },
      ],
    },
    {
      name: "stripeCustomerId",
      label: "ID Cliente Stripe",
      type: "text",
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "addresses",
      label: "Direcciones",
      type: "array",
      fields: [
        {
          name: "street",
          label: "Calle",
          type: "text",
        },
        {
          name: "city",
          label: "Ciudad",
          type: "text",
        },
        {
          name: "state",
          label: "Estado",
          type: "text",
        },
        {
          name: "zipCode",
          label: "Código Postal",
          type: "text",
        },
        {
          name: "country",
          label: "País",
          type: "text",
        },
        {
          name: "isDefault",
          label: "Dirección Principal",
          type: "checkbox",
          defaultValue: false,
        },
      ],
    },
  ],
};
