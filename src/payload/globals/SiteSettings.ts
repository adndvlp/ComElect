import type { GlobalConfig } from "payload";
import { isAdmin } from "../access";

const validateTaxRate = (value: number | null | undefined) =>
  value == null || (Number.isInteger(value) && value >= 0 && value <= 10000) || "Usa puntos base entre 0 y 10000.";

export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Configuración del Sitio",
  access: {
    read: () => true,
    update: isAdmin,
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Redes Sociales",
          fields: [
            {
              name: "socialMedia",
              type: "group",
              label: "Redes Sociales",
              fields: [
                {
                  name: "facebook",
                  type: "text",
                  label: "Facebook URL",
                  admin: {
                    placeholder: "https://facebook.com/tu-pagina",
                  },
                },
                {
                  name: "instagram",
                  type: "text",
                  label: "Instagram URL",
                  admin: {
                    placeholder: "https://instagram.com/tu-cuenta",
                  },
                },
                {
                  name: "twitter",
                  type: "text",
                  label: "Twitter/X URL",
                  admin: {
                    placeholder: "https://twitter.com/tu-cuenta",
                  },
                },
                {
                  name: "tiktok",
                  type: "text",
                  label: "TikTok URL",
                  admin: {
                    placeholder: "https://tiktok.com/@tu-cuenta",
                  },
                },
                {
                  name: "whatsapp",
                  type: "text",
                  label: "WhatsApp",
                  admin: {
                    placeholder: "521234567890",
                    description:
                      "Solo el número con código de país, sin símbolos",
                  },
                },
              ],
            },
          ],
        },
        {
          label: "Información de Contacto",
          fields: [
            {
              name: "contact",
              type: "group",
              label: "Contacto",
              fields: [
                {
                  name: "email",
                  type: "email",
                  label: "Email de Contacto",
                  admin: {
                    placeholder: "contacto@mrv.com",
                  },
                },
                {
                  name: "phone",
                  type: "text",
                  label: "Teléfono",
                  admin: {
                    placeholder: "+52 123 456 7890",
                  },
                },
                {
                  name: "address",
                  type: "textarea",
                  label: "Dirección",
                  admin: {
                    placeholder: "Calle Principal #123, CDMX",
                  },
                },
              ],
            },
          ],
        },
        {
          label: "Envío y Pagos",
          fields: [
            {
              name: "commerce",
              type: "group",
              label: "Reservas e impuestos incluidos",
              fields: [
                { name: "reservationMinutes", type: "number", label: "Reserva (minutos)", min: 1, max: 1440, defaultValue: 60,
                  validate: (value: number | null | undefined) =>
                    value == null || (Number.isInteger(value) && value >= 1 && value <= 1440) || "Usa entre 1 y 1440 minutos." },
                { name: "productTaxBps", type: "number", label: "IVA de productos (1% = 100)", min: 0, max: 10000, defaultValue: 1600,
                  validate: validateTaxRate },
                { name: "shippingTaxBps", type: "number", label: "IVA de envío (1% = 100)", min: 0, max: 10000, defaultValue: 1600,
                  validate: validateTaxRate },
              ],
            },
            {
              name: "shipping",
              type: "group",
              label: "Configuración de Envío",
              fields: [
                {
                  name: "cost",
                  type: "number",
                  label: "Costo de Envío (MXN)",
                  required: true,
                  defaultValue: 150,
                  min: 0,
                  admin: {
                    description: "Costo fijo de envío en pesos mexicanos",
                  },
                },
                {
                  name: "freeShippingThreshold",
                  type: "number",
                  label: "Envío Gratis a partir de (MXN)",
                  defaultValue: 0,
                  min: 0,
                  admin: {
                    description:
                      "Monto mínimo para envío gratis (0 = desactivado)",
                  },
                },
              ],
            },
          ],
        },
        {
          label: "SEO",
          fields: [
            {
              name: "seo",
              type: "group",
              label: "SEO por Defecto",
              fields: [
                {
                  name: "title",
                  type: "text",
                  label: "Título del Sitio",
                  admin: {
                    placeholder: "MR.V - Jerseys de Fútbol",
                  },
                },
                {
                  name: "description",
                  type: "textarea",
                  label: "Descripción del Sitio",
                  admin: {
                    placeholder: "La mejor selección de jerseys de fútbol",
                  },
                },
                {
                  name: "keywords",
                  type: "text",
                  label: "Palabras Clave",
                  admin: {
                    placeholder: "jerseys, fútbol, deportes, camisetas",
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
