import { APIError, type CollectionConfig } from "payload";
import { currencies } from "@/src/commerce/money";
import { optionSignature, variantOptions } from "@/src/commerce/variant-options";
import { isStaff, serverField } from "../access";

const validateInteger = (value?: number | null) =>
  (value != null && Number.isInteger(value) && value >= 0 && value <= 99_999_999) || "Usa un entero entre 0 y 99999999.";

export const ProductVariants: CollectionConfig = {
  slug: "product-variants",
  labels: { singular: "Variante", plural: "Variantes" },
  admin: { useAsTitle: "sku", defaultColumns: ["sku", "product", "priceMinor", "currency", "stock", "isActive"] },
  access: {
    admin: isStaff, create: isStaff, update: isStaff, delete: () => false,
    read: ({ req }) => isStaff({ req }) ? true : {
      isActive: { equals: true }, "product.isActive": { equals: true },
    },
  },
  hooks: {
    beforeValidate: [({ data, operation, originalDoc }) => {
      if (!data) return data;
      const ordered = variantOptions.safeParse(data.options ?? originalDoc?.options ?? []);
      if (!ordered.success) throw new APIError("Cada atributo de una variante debe tener un nombre único.", 400);
      if (operation === "create" && !ordered.data.length) throw new APIError("Agrega una opción o edita la variante base.", 400);
      if (originalDoc?.isBase && ordered.data.length) throw new APIError("La variante base conserva las opciones heredadas.", 400);
      if (!originalDoc?.isBase && operation === "update" && !ordered.data.length) {
        throw new APIError("La variante necesita al menos una opción.", 400);
      }
      if (operation === "update" && data.currency && data.currency !== originalDoc?.currency && data.priceMinor == null) {
        throw new APIError("Captura el precio de la variante en la nueva moneda.", 400);
      }
      const sku = typeof data.sku === "string" ? data.sku.trim().toUpperCase() : originalDoc?.sku;
      if (/^BASE-\d+$/.test(sku ?? "") && sku !== originalDoc?.sku) {
        throw new APIError("El prefijo BASE se reserva para las variantes automáticas.", 400);
      }
      return { ...data, sku, optionsKey: optionSignature(ordered.data) };
    }],
  },
  fields: [
    { name: "product", type: "relationship", relationTo: "products", required: true, index: true,
      access: { update: serverField } },
    { name: "sku", label: "SKU", type: "text", required: true, unique: true, maxLength: 64 },
    { name: "priceMinor", label: "Precio en unidades menores", type: "number", required: true, validate: validateInteger,
      admin: { description: "Ejemplo: 1995 = 19,95 MXN o USD. En JPY captura yenes enteros." } },
    { name: "currency", label: "Moneda", type: "text", required: true, defaultValue: "MXN",
      validate: (value?: string | null) => currencies.some((currency) => currency === value) || "Elige MXN, USD o JPY." },
    { name: "stock", label: "Existencias de la variante", type: "number", required: true, defaultValue: 0,
      validate: validateInteger,
      admin: { condition: (data) => !data.isBase, description: "La variante base usa las existencias administradas en su producto." } },
    { name: "isActive", label: "Activa", type: "checkbox", defaultValue: true },
    { name: "isBase", label: "Variante base", type: "checkbox", defaultValue: false, admin: { readOnly: true },
      access: { create: serverField, update: serverField } },
    { name: "optionsKey", type: "text", admin: { hidden: true }, access: { create: serverField, update: serverField } },
    { name: "options", label: "Opciones", type: "array", maxRows: 8,
      admin: { condition: (data) => !data.isBase },
      fields: [
        { name: "name", label: "Atributo", type: "text", maxLength: 50, required: true },
        { name: "value", label: "Valor", type: "text", maxLength: 80, required: true },
      ] },
  ],
};
