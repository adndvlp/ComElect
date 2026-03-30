import { CollectionConfig } from "payload";
import { isAdmin } from "../access";

export const Orders: CollectionConfig = {
  slug: "orders",
  labels: {
    singular: "Pedido",
    plural: "Pedidos",
  },
  admin: {
    useAsTitle: "orderNumber",
    defaultColumns: ["orderNumber", "customer", "total", "status", "createdAt"],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false;
      if (user.role === "admin") return true;
      // Los clientes solo pueden ver sus propios pedidos
      return {
        customer: {
          equals: user.id,
        },
      };
    },
    create: () => true, // Cualquiera puede crear un pedido (checkout)
    update: isAdmin,
    delete: isAdmin,
    admin: ({ req: { user } }) => !!user && user.role === "admin",
  },
  fields: [
    {
      name: "orderNumber",
      label: "Número de Pedido",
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
      label: "Cliente",
      type: "relationship",
      relationTo: "users",
      required: false,
      admin: {
        description: "Usuario registrado (opcional para compras de invitados)",
      },
    },
    {
      name: "guestEmail",
      label: "Email del Invitado",
      type: "email",
      admin: {
        description: "Email del invitado si no hay usuario registrado",
        condition: (data) => !data.customer,
      },
    },
    {
      name: "guestName",
      label: "Nombre del Invitado",
      type: "text",
      admin: {
        description: "Nombre del invitado",
        condition: (data) => !data.customer,
      },
    },
    {
      name: "guestPhone",
      label: "Teléfono del Invitado",
      type: "text",
      admin: {
        description: "Teléfono del invitado",
        condition: (data) => !data.customer,
      },
    },
    {
      name: "items",
      label: "Artículos",
      type: "array",
      required: true,
      fields: [
        {
          name: "product",
          label: "Producto",
          type: "relationship",
          relationTo: "products",
          required: true,
        },
        {
          name: "quantity",
          label: "Cantidad",
          type: "number",
          required: true,
          min: 1,
        },
        {
          name: "price",
          label: "Precio",
          type: "number",
          required: true,
          admin: {
            description: "Precio en el momento de la compra",
          },
        },
        {
          name: "personalization",
          label: "Personalización",
          type: "group",
          fields: [
            {
              name: "type",
              label: "Tipo",
              type: "select",
              options: [
                { label: "Estándar", value: "standard" },
                { label: "Oficial", value: "official" },
              ],
            },
            { name: "name", label: "Nombre", type: "text" },
            { name: "number", label: "Número", type: "text" },
            { name: "price", label: "Precio", type: "number" },
          ],
        },
      ],
    },
    {
      name: "subtotal",
      label: "Subtotal",
      type: "number",
      required: true,
    },
    {
      name: "shipping",
      label: "Envío",
      type: "number",
      required: true,
      defaultValue: 0,
    },
    {
      name: "tax",
      label: "Impuesto",
      type: "number",
      required: true,
      defaultValue: 0,
    },
    {
      name: "total",
      label: "Total",
      type: "number",
      required: true,
    },
    {
      name: "shippingAddress",
      label: "Dirección de Envío",
      type: "group",
      fields: [
        { name: "street", label: "Calle", type: "text", required: true },
        { name: "city", label: "Ciudad", type: "text", required: true },
        { name: "state", label: "Estado", type: "text", required: true },
        { name: "zipCode", label: "Código Postal", type: "text", required: true },
        { name: "country", label: "País", type: "text", required: true },
      ],
    },
    {
      name: "billingAddress",
      label: "Dirección de Facturación",
      type: "group",
      fields: [
        { name: "street", label: "Calle", type: "text" },
        { name: "city", label: "Ciudad", type: "text" },
        { name: "state", label: "Estado", type: "text" },
        { name: "zipCode", label: "Código Postal", type: "text" },
        { name: "country", label: "País", type: "text" },
      ],
    },
    {
      name: "status",
      label: "Estado del Pedido",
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
      label: "Estado del Pago",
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
      label: "ID Pago Stripe",
      type: "text",
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "trackingNumber",
      label: "Número de Seguimiento",
      type: "text",
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "notes",
      label: "Notas",
      type: "textarea",
    },
  ],
};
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
