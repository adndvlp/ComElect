import { APIError, type CollectionConfig, type Field } from "payload";
import { isStaff, serverField, staffAccess } from "../access";

const fulfillmentFields = new Set(["status", "trackingNumber", "notes"]);
const fulfillmentTransitions: Record<string, string[]> = {
  pending: ["processing", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
};

export const Orders: CollectionConfig = {
  slug: "orders",
  labels: {
    singular: "Pedido",
    plural: "Pedidos",
  },
  admin: {
    useAsTitle: "orderNumber",
    defaultColumns: ["orderNumber", "customer", "total", "paymentStatus", "requiresPaymentReview"],
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false;
      if (user.role === "admin" || user.role === "editor") return true;
      // Los clientes solo pueden ver sus propios pedidos
      return {
        customer: {
          equals: user.id,
        },
      };
    },
    create: () => false,
    update: isStaff,
    delete: () => false,
    admin: isStaff,
  },
  hooks: {
    beforeChange: [({ data, originalDoc, operation }) => {
      if (operation !== "update" || data.status == null || data.status === originalDoc.status) return data;
      if (!["paid", "partially_refunded"].includes(originalDoc.paymentStatus)
        || originalDoc.requiresPaymentReview
        || !fulfillmentTransitions[originalDoc.status]?.includes(data.status)) {
        throw new APIError("El pedido no admite ese cambio de preparación.", 400);
      }
      return data;
    }],
  },
  fields: ([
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
        { name: "variant", type: "relationship", relationTo: "product-variants" },
        { name: "titleSnapshot", label: "Producto al comprar", type: "text" },
        { name: "skuSnapshot", label: "SKU al comprar", type: "text" },
        {
          name: "quantity",
          label: "Cantidad",
          type: "number",
          required: true,
          min: 1,
        },
        { name: "size", label: "Talla", type: "text" },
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
    { name: "currency", label: "Moneda", type: "text", defaultValue: "MXN" },
    { name: "totalMinor", label: "Total en unidades menores", type: "number" },
    { name: "priceSnapshot", type: "json", admin: { hidden: true }, access: { read: staffAccess } },
    { name: "requiresPaymentReview", label: "Pago por verificar", type: "checkbox", defaultValue: false },
    {
      name: "shippingAddress",
      label: "Dirección de Envío",
      type: "group",
      fields: [
        { name: "recipient", label: "Destinatario", type: "text" },
        { name: "phone", label: "Teléfono de entrega", type: "text" },
        { name: "street", label: "Calle", type: "text", required: true },
        { name: "city", label: "Ciudad", type: "text", required: true },
        { name: "state", label: "Estado", type: "text", required: true },
        {
          name: "zipCode",
          label: "Código Postal",
          type: "text",
          required: true,
        },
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
        { label: "Procesando", value: "processing" },
        { label: "Pagado", value: "paid" },
        { label: "Completado (histórico)", value: "completed" },
        { label: "Fallido", value: "failed" },
        { label: "Cancelado", value: "canceled" },
        { label: "Reembolso parcial", value: "partially_refunded" },
        { label: "Reembolsado", value: "refunded" },
      ],
    },
    {
      name: "stripePaymentIntentId",
      label: "ID Pago Stripe",
      type: "text",
      access: { read: staffAccess },
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "trackingNumber",
      label: "Número de Seguimiento",
      type: "text",
      maxLength: 120,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "notes",
      label: "Notas",
      type: "textarea",
      maxLength: 4000,
      access: { read: staffAccess },
    },
  ] as Field[]).map((field) => {
    if (!("name" in field) || field.type === "join" || field.type === "ui" || fulfillmentFields.has(field.name)) return field;
    return { ...field, access: { ...field.access, update: serverField } };
  }),
};
