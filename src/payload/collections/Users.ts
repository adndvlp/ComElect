import type { CollectionConfig } from "payload";
import { protectUserCreation } from "@/src/commerce/bootstrap";
import { adminField, isAdmin, isAdminOrSelf, isStaff, serverField } from "../access";

export const Users: CollectionConfig = {
  slug: "users",
  labels: {
    singular: "Usuario",
    plural: "Usuarios",
  },
  auth: {
    useAPIKey: true,
    cookies: { sameSite: "Lax", secure: process.env.NODE_ENV === "production" },
  },
  admin: {
    useAsTitle: "email",
    hidden: ({ user }) => user?.role !== "admin",
  },
  access: {
    create: isAdmin,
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
    admin: isStaff,
  },
  hooks: { beforeValidate: [protectUserCreation] },
  fields: [
    {
      name: "setupCode",
      label: "Código de instalación",
      type: "text",
      virtual: true,
      access: { read: serverField, update: serverField },
      admin: { readOnly: false, condition: (_data, _siblingData, { user }) => !user },
    },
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
      access: { create: adminField, update: adminField },
      options: [
        { label: "Administrador", value: "admin" },
        { label: "Editor", value: "editor" },
        { label: "Cliente", value: "customer" },
      ],
    },
    {
      name: "stripeCustomerId",
      label: "ID Cliente Stripe",
      type: "text",
      access: { read: adminField, create: serverField, update: serverField },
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
