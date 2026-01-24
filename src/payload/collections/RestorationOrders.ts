import { CollectionConfig } from "payload";
import { isAdminOrEditor } from "../access";

export const RestorationOrders: CollectionConfig = {
  slug: "restoration-orders",
  admin: {
    useAsTitle: "customerName",
    defaultColumns: [
      "customerName",
      "jerseyTeam",
      "serviceType",
      "status",
      "createdAt",
    ],
    group: "Órdenes",
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false;
      // Solo admins/editores pueden ver todas las órdenes de restauración
      return user.role === "admin" || user.role === "editor";
    },
    create: () => true, // Cualquiera puede crear una orden de restauración (formulario público)
    update: isAdminOrEditor,
    delete: isAdminOrEditor,
    admin: ({ req: { user } }) =>
      !!user && (user.role === "admin" || user.role === "editor"),
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Información del Cliente",
          fields: [
            {
              name: "customerName",
              label: "Nombre Completo",
              type: "text",
              required: true,
            },
            {
              name: "customerEmail",
              label: "Email",
              type: "email",
              required: true,
            },
            {
              name: "customerPhone",
              label: "Teléfono",
              type: "text",
              required: true,
            },
          ],
        },
        {
          label: "Detalles del Jersey",
          fields: [
            {
              name: "jerseyTeam",
              label: "Equipo",
              type: "text",
              required: true,
            },
            {
              name: "jerseyYear",
              label: "Año/Temporada",
              type: "text",
            },
            {
              name: "condition",
              label: "Estado",
              type: "select",
              required: true,
              options: [
                { label: "Excelente", value: "excelente" },
                { label: "Bueno", value: "bueno" },
                { label: "Regular", value: "regular" },
                { label: "Malo", value: "malo" },
              ],
            },
            {
              name: "photos",
              label: "Fotos del Jersey",
              type: "array",
              fields: [
                {
                  name: "photo",
                  type: "upload",
                  relationTo: "media",
                  required: true,
                },
                {
                  name: "description",
                  type: "text",
                },
              ],
            },
          ],
        },
        {
          label: "Servicio",
          fields: [
            {
              name: "serviceType",
              label: "Tipo de Servicio",
              type: "select",
              required: true,
              options: [
                { label: "Reparación de Costuras", value: "costuras" },
                { label: "Limpieza Profunda", value: "limpieza" },
                { label: "Reimpresión de Logos", value: "logos" },
                { label: "Reparación de Telas", value: "telas" },
                { label: "Restauración Completa", value: "completa" },
                { label: "Tratamiento Protector", value: "protector" },
              ],
            },
            {
              name: "description",
              label: "Descripción del Problema",
              type: "textarea",
              required: true,
            },
            {
              name: "estimatedPrice",
              label: "Presupuesto Estimado",
              type: "number",
              admin: {
                description: "Precio estimado por el administrador",
              },
            },
          ],
        },
        {
          label: "Estado y Seguimiento",
          fields: [
            {
              name: "status",
              label: "Estado",
              type: "select",
              required: true,
              defaultValue: "pendiente",
              options: [
                { label: "Pendiente", value: "pendiente" },
                { label: "Presupuesto Enviado", value: "cotizado" },
                { label: "Aceptado", value: "aceptado" },
                { label: "En Proceso", value: "en-proceso" },
                { label: "Completado", value: "completado" },
                { label: "Rechazado", value: "rechazado" },
              ],
              admin: {
                position: "sidebar",
              },
            },
            {
              name: "requestedAt",
              label: "Fecha de Solicitud",
              type: "date",
              admin: {
                position: "sidebar",
                date: {
                  displayFormat: "d MMM yyy",
                },
              },
              hooks: {
                beforeValidate: [
                  ({ value }) => {
                    if (!value) {
                      return new Date();
                    }
                    return value;
                  },
                ],
              },
            },
            {
              name: "quotedAt",
              label: "Fecha de Presupuesto",
              type: "date",
              admin: {
                position: "sidebar",
              },
            },
            {
              name: "startedAt",
              label: "Fecha de Inicio",
              type: "date",
              admin: {
                position: "sidebar",
              },
            },
            {
              name: "completedAt",
              label: "Fecha de Finalización",
              type: "date",
              admin: {
                position: "sidebar",
              },
            },
            {
              name: "notes",
              label: "Notas Internas",
              type: "richText",
              admin: {
                description: "Notas para uso interno del equipo",
              },
            },
            {
              name: "beforeAfterPhotos",
              label: "Fotos Antes/Después",
              type: "array",
              fields: [
                {
                  name: "before",
                  label: "Antes",
                  type: "upload",
                  relationTo: "media",
                },
                {
                  name: "after",
                  label: "Después",
                  type: "upload",
                  relationTo: "media",
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
