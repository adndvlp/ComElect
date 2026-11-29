import { APIError, type GlobalConfig } from "payload";
import { isAdmin } from "../access";
import { currencies, toMinor, type Currency } from "@/src/commerce/money";

const validateTaxRate = (value: number | null | undefined) =>
  value == null || (Number.isInteger(value) && value >= 0 && value <= 10000) || "Usa puntos base entre 0 y 10000.";

export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Configuración del Sitio",
  access: {
    read: () => true,
    update: isAdmin,
  },
  hooks: {
    beforeValidate: [async ({ data, originalDoc, req }) => {
      if (!data) return data;
      const oldCurrency = originalDoc?.region?.currency ?? "MXN";
      const currency: Currency = data.region?.currency ?? oldCurrency;
      const shipping = { ...originalDoc?.shipping, ...data.shipping };
      if (currency !== oldCurrency) {
        const active = await req.payload.count({
          collection: "products", req, overrideAccess: true, where: { isActive: { equals: true } },
        });
        if (active.totalDocs) throw new APIError("Archiva el catálogo activo antes de cambiar la moneda base.", 409);
        if (!data.confirmRepricing || data.shipping?.cost == null || data.shipping?.freeShippingThreshold == null) {
          throw new APIError("Captura y confirma los importes de envío en la nueva moneda.", 400);
        }
      }
      if ((shipping.currency ?? "MXN") !== currency) {
        throw new APIError("La moneda del envío debe coincidir con la moneda base.", 400);
      }
      try {
        toMinor(shipping.cost ?? 150, currency);
        toMinor(shipping.freeShippingThreshold ?? 0, currency);
      } catch {
        throw new APIError("Revisa la precisión de los importes de envío para esta moneda.", 400);
      }
      return data;
    }],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Tienda",
          fields: [
            {
              name: "branding", label: "Marca", type: "group",
              fields: [
                { name: "name", label: "Nombre de la tienda", type: "text", defaultValue: "ComElect", maxLength: 80 },
                { name: "logo", type: "upload", relationTo: "media" },
                { name: "favicon", type: "upload", relationTo: "media" },
                { name: "accent", label: "Color de acento", type: "text", defaultValue: "#267875",
                  validate: (value?: string | null) =>
                    !value || /^#[0-9a-f]{6}$/i.test(value) || "Escribe un color hexadecimal de seis dígitos." },
                { name: "font", label: "Tipografía", type: "text", defaultValue: "system",
                  validate: (value?: string | null) => value === "system" || value === "serif" || "Elige system o serif." },
              ],
            },
            {
              name: "region", label: "Región de la tienda", type: "group",
              fields: [
                { name: "locale", label: "Idioma", type: "text", defaultValue: "es-MX",
                  validate: (value?: string | null) => value === "es-MX" || value === "en-US" || "Elige es-MX o en-US." },
                { name: "country", label: "País", type: "text", defaultValue: "MX",
                  validate: (value?: string | null) => value === "MX" || value === "US" || "Elige MX o US." },
                { name: "currency", label: "Moneda base", type: "text", defaultValue: "MXN",
                  validate: (value?: string | null) => currencies.some((currency) => currency === value) || "Elige MXN, USD o JPY.",
                  admin: { description: "Archiva el catálogo antes de cambiar la moneda y fija los precios y el envío en la nueva moneda." } },
              ],
            },
            { name: "confirmRepricing", label: "Confirmo los importes de envío en la nueva moneda",
              type: "checkbox", virtual: true, defaultValue: false },
          ],
        },
        {
          label: "Políticas",
          fields: [{
            name: "policies", type: "group", fields: [
              { name: "privacy", label: "Privacidad", type: "textarea", maxLength: 12000 },
              { name: "shipping", label: "Envíos", type: "textarea", maxLength: 12000 },
              { name: "returns", label: "Devoluciones", type: "textarea", maxLength: 12000 },
              { name: "terms", label: "Términos", type: "textarea", maxLength: 12000 },
            ],
          }],
        },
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
                    placeholder: "contacto@example.com",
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
                { name: "currency", label: "Moneda del envío", type: "text", defaultValue: "MXN", required: true,
                  validate: (value?: string | null) => currencies.some((currency) => currency === value) || "Elige MXN, USD o JPY.",
                  admin: { description: "Al cambiar la moneda base, configura nuevamente los importes de envío." } },
                {
                  name: "cost",
                  type: "number",
                  label: "Costo fijo de envío",
                  required: true,
                  defaultValue: 150,
                  min: 0,
                  admin: {
                    description: "Importe expresado en la moneda de envío",
                  },
                },
                {
                  name: "freeShippingThreshold",
                  type: "number",
                  label: "Envío gratis a partir de",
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
                    placeholder: "ComElect",
                  },
                },
                {
                  name: "description",
                  type: "textarea",
                  label: "Descripción del Sitio",
                  admin: {
                    placeholder: "Describe tu tienda",
                  },
                },
                {
                  name: "keywords",
                  type: "text",
                  label: "Palabras Clave",
                  admin: {
                    placeholder: "tienda, catálogo",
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
