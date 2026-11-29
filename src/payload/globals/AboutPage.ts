import type { GlobalConfig } from "payload";
import { isStaff } from "../access";

export const AboutPage: GlobalConfig = {
  slug: "about-page",
  label: "Página Nosotros",
  access: {
    read: () => true,
    update: isStaff,
  },
  fields: [
    {
      name: "hero",
      type: "group",
      label: "Sección Hero",
      fields: [
        {
          name: "title",
          type: "text",
          label: "Título Principal",
          required: true,
          defaultValue: "Nuestra Historia",
        },
        {
          name: "subtitle",
          type: "textarea",
          label: "Subtítulo",
          required: true,
          defaultValue:
            "Más que jerseys, creamos experiencias que conectan pasiones",
        },
        {
          name: "backgroundImage",
          type: "upload",
          label: "Imagen de Fondo",
          relationTo: "media",
        },
      ],
    },
    {
      name: "story",
      type: "group",
      label: "Nuestra Historia",
      fields: [
        {
          name: "title",
          type: "text",
          label: "Título",
          defaultValue: "¿Quiénes Somos?",
        },
        {
          name: "content",
          type: "richText",
          label: "Contenido",
          required: true,
        },
        {
          name: "image",
          type: "upload",
          label: "Imagen",
          relationTo: "media",
        },
      ],
    },
    {
      name: "mission",
      type: "group",
      label: "Misión",
      fields: [
        {
          name: "title",
          type: "text",
          label: "Título",
          defaultValue: "Nuestra Misión",
        },
        {
          name: "description",
          type: "textarea",
          label: "Descripción",
        },
        {
          name: "icon",
          type: "select",
          label: "Icono",
          options: [
            { label: "Corazón", value: "heart" },
            { label: "Estrella", value: "star" },
            { label: "Meta", value: "target" },
            { label: "Trofeo", value: "trophy" },
          ],
          defaultValue: "heart",
        },
      ],
    },
    {
      name: "vision",
      type: "group",
      label: "Visión",
      fields: [
        {
          name: "title",
          type: "text",
          label: "Título",
          defaultValue: "Nuestra Visión",
        },
        {
          name: "description",
          type: "textarea",
          label: "Descripción",
        },
        {
          name: "icon",
          type: "select",
          label: "Icono",
          options: [
            { label: "Ojo", value: "eye" },
            { label: "Brújula", value: "compass" },
            { label: "Cohete", value: "rocket" },
            { label: "Globo", value: "globe" },
          ],
          defaultValue: "eye",
        },
      ],
    },
    {
      name: "values",
      type: "array",
      label: "Valores",
      minRows: 3,
      maxRows: 6,
      fields: [
        {
          name: "title",
          type: "text",
          label: "Título",
          required: true,
        },
        {
          name: "description",
          type: "textarea",
          label: "Descripción",
          required: true,
        },
        {
          name: "icon",
          type: "select",
          label: "Icono",
          options: [
            { label: "Escudo", value: "shield" },
            { label: "Verificado", value: "check" },
            { label: "Usuarios", value: "users" },
            { label: "Herramienta", value: "tool" },
            { label: "Premio", value: "award" },
            { label: "Fuego", value: "fire" },
          ],
          required: true,
        },
      ],
    },
    {
      name: "team",
      type: "array",
      label: "Equipo",
      fields: [
        {
          name: "name",
          type: "text",
          label: "Nombre",
          required: true,
        },
        {
          name: "role",
          type: "text",
          label: "Cargo",
          required: true,
        },
        {
          name: "bio",
          type: "textarea",
          label: "Biografía",
        },
        {
          name: "image",
          type: "upload",
          label: "Foto",
          relationTo: "media",
        },
        {
          name: "social",
          type: "group",
          label: "Redes Sociales",
          fields: [
            {
              name: "instagram",
              type: "text",
              label: "Instagram URL",
            },
            {
              name: "linkedin",
              type: "text",
              label: "LinkedIn URL",
            },
            {
              name: "twitter",
              type: "text",
              label: "Twitter URL",
            },
          ],
        },
      ],
    },
    {
      name: "stats",
      type: "array",
      label: "Estadísticas",
      minRows: 3,
      maxRows: 4,
      fields: [
        {
          name: "number",
          type: "text",
          label: "Número",
          required: true,
          admin: {
            placeholder: "1000+",
          },
        },
        {
          name: "label",
          type: "text",
          label: "Etiqueta",
          required: true,
          admin: {
            placeholder: "Clientes Satisfechos",
          },
        },
      ],
    },
    {
      name: "gallery",
      type: "array",
      label: "Galería de Imágenes",
      fields: [
        {
          name: "image",
          type: "upload",
          label: "Imagen",
          relationTo: "media",
          required: true,
        },
        {
          name: "caption",
          type: "text",
          label: "Descripción",
        },
      ],
    },
    {
      name: "cta",
      type: "group",
      label: "Llamado a la Acción",
      fields: [
        {
          name: "title",
          type: "text",
          label: "Título",
          defaultValue: "¿Listo para unirte?",
        },
        {
          name: "description",
          type: "textarea",
          label: "Descripción",
          defaultValue: "Explora nuestra colección de jerseys premium",
        },
        {
          name: "buttonText",
          type: "text",
          label: "Texto del Botón",
          defaultValue: "Ver Productos",
        },
        {
          name: "buttonLink",
          type: "text",
          label: "Link del Botón",
          defaultValue: "/productos",
        },
      ],
    },
  ],
};
