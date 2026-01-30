import { CollectionConfig } from "payload";
import { isAdminOrEditor } from "../access";

export const Orders: CollectionConfig = {
  slug: "orders",
  admin: {
    useAsTitle: "orderNumber",
    defaultColumns: ["orderNumber", "customer", "total", "status", "createdAt"],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false;
      if (user.role === "admin" || user.role === "editor") {
        return true;
      }
      // Customers solo pueden ver sus propias órdenes
      return {
        customer: {
          equals: user.id,
        },
      };
    },
    create: () => true, // Cualquiera puede crear una orden (proceso de checkout)
    update: isAdminOrEditor, // Solo admins/editores pueden actualizar órdenes
    delete: isAdminOrEditor,
    admin: ({ req: { user } }) =>
      !!user && (user.role === "admin" || user.role === "editor"),
  },
  fields: [
    {
      name: "orderNumber",
      type: "text",
      required: true,
      unique: true,
      admin: {
        readOnly: true,
      },
      hooks: {
        beforeChange: [
          ({ value }) => {
            if (!value) {
              return `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
            }
            return value;
          },
        ],
      },
    },
    {
      name: "customer",
      type: "relationship",
      relationTo: "users",
      required: false,
      admin: {
        description: "Usuario registrado (opcional para compras de invitados)",
      },
    },
    {
      name: "guestEmail",
      type: "email",
      admin: {
        description: "Email del invitado si no hay usuario registrado",
        condition: (data) => !data.customer,
      },
    },
    {
      name: "guestName",
      type: "text",
      admin: {
        description: "Nombre del invitado",
        condition: (data) => !data.customer,
      },
    },
    {
      name: "guestPhone",
      type: "text",
      admin: {
        description: "Teléfono del invitado",
        condition: (data) => !data.customer,
      },
    },
    {
      name: "items",
      type: "array",
      required: true,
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
        },
        {
          name: "price",
          type: "number",
          required: true,
          admin: {
            description: "Precio en el momento de la compra",
          },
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
      name: "subtotal",
      type: "number",
      required: true,
    },
    {
      name: "shipping",
      type: "number",
      required: true,
      defaultValue: 0,
    },
    {
      name: "tax",
      type: "number",
      required: true,
      defaultValue: 0,
    },
    {
      name: "total",
      type: "number",
      required: true,
    },
    {
      name: "shippingAddress",
      type: "group",
      fields: [
        { name: "street", type: "text", required: true },
        { name: "city", type: "text", required: true },
        { name: "state", type: "text", required: true },
        { name: "zipCode", type: "text", required: true },
        { name: "country", type: "text", required: true },
      ],
    },
    {
      name: "billingAddress",
      type: "group",
      fields: [
        { name: "street", type: "text" },
        { name: "city", type: "text" },
        { name: "state", type: "text" },
        { name: "zipCode", type: "text" },
        { name: "country", type: "text" },
      ],
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "pending",
      options: [
        { label: "Pendiente", value: "pending" },
        { label: "Pagada", value: "paid" },
        { label: "En Proceso", value: "processing" },
        { label: "Enviada", value: "shipped" },
        { label: "Entregada", value: "delivered" },
        { label: "Cancelada", value: "cancelled" },
        { label: "Reembolsada", value: "refunded" },
      ],
    },
    {
      name: "paymentStatus",
      type: "select",
      required: true,
      defaultValue: "pending",
      options: [
        { label: "Pendiente", value: "pending" },
        { label: "Completado", value: "completed" },
        { label: "Fallido", value: "failed" },
        { label: "Reembolsado", value: "refunded" },
      ],
    },
    {
      name: "stripePaymentIntentId",
      type: "text",
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "trackingNumber",
      type: "text",
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "notes",
      type: "textarea",
    },
  ],
};
