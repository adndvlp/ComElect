# 🚀 Guía de Setup - Ecommerce MR.V

**Última actualización:** Enero 2026  
**Stack:** Next.js 16.1 + Payload CMS 3.72 + PostgreSQL 18 + Stripe + Railway

---

## 📋 Tabla de Contenidos

1. [Requisitos Previos](#requisitos-previos)
2. [Setup Inicial del Proyecto](#setup-inicial-del-proyecto)
3. [Configuración de Payload CMS](#configuración-de-payload-cms)
4. [Configuración de PostgreSQL](#configuración-de-postgresql)
5. [Configuración de Stripe](#configuración-de-stripe)
6. [Configuración de Tailwind CSS](#configuración-de-tailwind-css)
7. [Configuración de GSAP](#configuración-de-gsap)
8. [Deploy en Railway](#deploy-en-railway)
9. [Troubleshooting](#troubleshooting)

---

## 🔧 Requisitos Previos

### Software Necesario

```bash
# Node.js (recomendado v20 LTS o v22 LTS)
node --version  # v20.x.x o superior

# npm (viene con Node.js)
npm --version  # v10.x.x o superior

# Git
git --version  # v2.x.x o superior
```

### Cuentas Necesarias

1. **GitHub** - Para control de versiones
2. **Railway** - Para hosting y database
3. **Stripe** - Para pagos (cuenta de prueba gratuita)
4. **Email Provider** (Opcional) - Resend, SendGrid, o similar

---

## 🎯 Setup Inicial del Proyecto

### Paso 1: Crear el Proyecto con Next.js 16

```bash
# Crear nuevo proyecto Next.js
npx create-next-app@latest mrv-ecommerce

# Durante la instalación, selecciona:
✔ Would you like to use TypeScript? … Yes
✔ Would you like to use ESLint? … Yes
✔ Would you like to use Tailwind CSS? … Yes
✔ Would you like your code inside a `src/` directory? … Yes
✔ Would you like to use App Router? … Yes
✔ Would you like to use Turbopack for `next dev`? … Yes
✔ Would you like to customize the import alias (@/* by default)? … No

# Navegar al directorio
cd mrv-ecommerce
```

### Paso 2: Verificar Next.js 16.1

```bash
# Verificar versión instalada
cat package.json | grep "next"

# Si no es 16.1.x, actualizar:
npm install next@latest react@latest react-dom@latest

# Verificar versiones
npm list next react react-dom
```

### Paso 3: Instalar Dependencias Base

```bash
# Dependencias principales
npm install payload @payloadcms/db-postgres @payloadcms/next @payloadcms/richtext-lexical

# Stripe
npm install stripe @stripe/stripe-js

# GSAP
npm install gsap @gsap/react

# Utilidades
npm install react-hook-form zod zustand

# PostgreSQL driver
npm install pg

# Email (opcional - usar uno de estos)
npm install resend
# O npm install @sendgrid/mail
# O npm install nodemailer

# Dev dependencies
npm install -D @types/node @types/react @types/react-dom typescript
```

### Paso 4: Estructura de Directorios

```bash
# Crear estructura de carpetas
mkdir -p src/app/\(frontend\)/{productos,categorias,carrito,checkout,cuenta,buscar,nosotros}
mkdir -p src/app/\(auth\)/{login,registro,recuperar-password}
mkdir -p src/app/api/{webhooks/stripe,checkout}
mkdir -p src/payload/{collections,globals,access,hooks}
mkdir -p src/components/{layout,products,cart,checkout,ui,animations}
mkdir -p src/lib
mkdir -p src/hooks
mkdir -p src/types
mkdir -p src/styles
mkdir -p public/{images,fonts}
```

---

## ⚙️ Configuración de Payload CMS

### Paso 1: Crear Archivo de Configuración

Crear `payload.config.ts` en la raíz del proyecto:

```typescript
import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "path";
import { fileURLToPath } from "url";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  // Nombre de tu aplicación
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",

  // Admin panel
  admin: {
    user: "users",
    meta: {
      titleSuffix: "- MR.V Admin",
      favicon: "/favicon.ico",
    },
  },

  // Collections (las crearemos después)
  collections: [],

  // Globals (configuraciones globales)
  globals: [],

  // Editor de texto enriquecido
  editor: lexicalEditor({}),

  // Database adapter para PostgreSQL
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI,
    },
  }),

  // TypeScript
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },

  // Secret key (generar una segura)
  secret: process.env.PAYLOAD_SECRET || "",

  // Configuración de archivos
  upload: {
    limits: {
      fileSize: 5000000, // 5MB
    },
  },
});
```

### Paso 2: Crear Colección de Usuarios

Crear `src/payload/collections/Users.ts`:

```typescript
import { CollectionConfig } from "payload";

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    useAPIKey: true,
  },
  admin: {
    useAsTitle: "email",
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "firstName",
      type: "text",
      required: true,
    },
    {
      name: "lastName",
      type: "text",
      required: true,
    },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "customer",
      options: [
        { label: "Admin", value: "admin" },
        { label: "Editor", value: "editor" },
        { label: "Customer", value: "customer" },
      ],
    },
    {
      name: "stripeCustomerId",
      type: "text",
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "addresses",
      type: "array",
      fields: [
        {
          name: "street",
          type: "text",
        },
        {
          name: "city",
          type: "text",
        },
        {
          name: "state",
          type: "text",
        },
        {
          name: "zipCode",
          type: "text",
        },
        {
          name: "country",
          type: "text",
        },
        {
          name: "isDefault",
          type: "checkbox",
          defaultValue: false,
        },
      ],
    },
  ],
};
```

### Paso 3: Crear Colección de Media

Crear `src/payload/collections/Media.ts`:

```typescript
import { CollectionConfig } from "payload";

export const Media: CollectionConfig = {
  slug: "media",
  upload: {
    staticDir: "media",
    imageSizes: [
      {
        name: "thumbnail",
        width: 400,
        height: 300,
        position: "centre",
      },
      {
        name: "card",
        width: 768,
        height: 1024,
        position: "centre",
      },
      {
        name: "tablet",
        width: 1024,
        height: undefined,
        position: "centre",
      },
    ],
    adminThumbnail: "thumbnail",
    mimeTypes: ["image/*"],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
    },
  ],
};
```

### Paso 4: Crear Colección de Products

Crear `src/payload/collections/Products.ts`:

```typescript
import { CollectionConfig } from "payload";

export const Products: CollectionConfig = {
  slug: "products",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "price", "stock", "isActive"],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      admin: {
        position: "sidebar",
      },
      hooks: {
        beforeValidate: [
          ({ value, data }) => {
            if (!value && data?.title) {
              return data.title
                .toLowerCase()
                .replace(/ /g, "-")
                .replace(/[^\w-]+/g, "");
            }
            return value;
          },
        ],
      },
    },
    {
      name: "description",
      type: "richText",
      required: true,
    },
    {
      name: "price",
      type: "number",
      required: true,
      min: 0,
    },
    {
      name: "compareAtPrice",
      type: "number",
      min: 0,
      admin: {
        description: "Precio antes del descuento",
      },
    },
    {
      name: "sku",
      type: "text",
      required: true,
      unique: true,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "images",
      type: "array",
      required: true,
      minRows: 1,
      maxRows: 10,
      fields: [
        {
          name: "image",
          type: "upload",
          relationTo: "media",
          required: true,
        },
      ],
    },
    {
      name: "category",
      type: "relationship",
      relationTo: "categories",
      hasMany: false,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "stock",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "isActive",
      type: "checkbox",
      defaultValue: true,
      admin: {
        position: "sidebar",
      },
    },
    {
      name: "weight",
      type: "number",
      admin: {
        description: "Peso en kg",
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: "SEO",
          fields: [
            {
              name: "seo",
              type: "group",
              fields: [
                {
                  name: "title",
                  type: "text",
                  admin: {
                    description: "Máximo 60 caracteres",
                  },
                },
                {
                  name: "description",
                  type: "textarea",
                  admin: {
                    description: "Máximo 160 caracteres",
                  },
                },
                {
                  name: "keywords",
                  type: "text",
                  hasMany: true,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
```

### Paso 5: Crear Colección de Categories

Crear `src/payload/collections/Categories.ts`:

```typescript
import { CollectionConfig } from "payload";

export const Categories: CollectionConfig = {
  slug: "categories",
  admin: {
    useAsTitle: "name",
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      hooks: {
        beforeValidate: [
          ({ value, data }) => {
            if (!value && data?.name) {
              return data.name
                .toLowerCase()
                .replace(/ /g, "-")
                .replace(/[^\w-]+/g, "");
            }
            return value;
          },
        ],
      },
    },
    {
      name: "description",
      type: "textarea",
    },
    {
      name: "image",
      type: "upload",
      relationTo: "media",
    },
    {
      name: "parent",
      type: "relationship",
      relationTo: "categories",
      hasMany: false,
      admin: {
        description: "Categoría padre (para subcategorías)",
      },
    },
    {
      name: "order",
      type: "number",
      defaultValue: 0,
      admin: {
        description: "Orden de visualización",
      },
    },
  ],
};
```

### Paso 6: Crear Colección de Orders

Crear `src/payload/collections/Orders.ts`:

```typescript
import { CollectionConfig } from "payload";

export const Orders: CollectionConfig = {
  slug: "orders",
  admin: {
    useAsTitle: "orderNumber",
    defaultColumns: ["orderNumber", "customer", "total", "status", "createdAt"],
  },
  access: {
    read: ({ req: { user } }) => {
      if (user?.role === "admin" || user?.role === "editor") {
        return true;
      }
      return {
        customer: {
          equals: user?.id,
        },
      };
    },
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
      required: true,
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
```

### Paso 7: Actualizar payload.config.ts

```typescript
import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "path";
import { fileURLToPath } from "url";

// Import collections
import { Users } from "./src/payload/collections/Users";
import { Media } from "./src/payload/collections/Media";
import { Products } from "./src/payload/collections/Products";
import { Categories } from "./src/payload/collections/Categories";
import { Orders } from "./src/payload/collections/Orders";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",

  admin: {
    user: "users",
    meta: {
      titleSuffix: "- MR.V Admin",
      favicon: "/favicon.ico",
    },
  },

  collections: [Users, Products, Categories, Orders, Media],

  globals: [],

  editor: lexicalEditor({}),

  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI,
    },
  }),

  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },

  secret: process.env.PAYLOAD_SECRET || "",

  upload: {
    limits: {
      fileSize: 5000000,
    },
  },
});
```

### Paso 8: Integrar Payload con Next.js

Crear `src/app/(payload)/admin/[[...segments]]/page.tsx`:

```typescript
import { AdminView } from "@payloadcms/next/views";
import configPromise from "@/payload.config";

export default AdminView({
  config: configPromise,
});
```

Actualizar `next.config.ts`:

```typescript
import { withPayload } from "@payloadcms/next/withPayload";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tu configuración de Next.js
  images: {
    domains: ["localhost"],
  },
};

export default withPayload(nextConfig);
```

---

## 🐘 Configuración de PostgreSQL

### Opción 1: Local (Desarrollo)

```bash
# Instalar PostgreSQL 18 localmente
# macOS (Homebrew)
brew install postgresql@18
brew services start postgresql@18

# Ubuntu/Debian
sudo apt update
sudo apt install postgresql-18

# Windows
# Descargar desde https://www.postgresql.org/download/windows/

# Crear base de datos
createdb mrv_ecommerce

# String de conexión para .env.local
DATABASE_URI=postgresql://usuario:password@localhost:5432/mrv_ecommerce
```

### Opción 2: Railway (Recomendado para Desarrollo y Producción)

Ver sección de [Deploy en Railway](#deploy-en-railway) más abajo.

---

## 💳 Configuración de Stripe

### Paso 1: Crear Cuenta

1. Ve a [https://stripe.com](https://stripe.com)
2. Registra una cuenta
3. Activa el modo de prueba (Test Mode)

### Paso 2: Obtener API Keys

1. Dashboard → Developers → API keys
2. Copia:
   - **Publishable key** (empieza con `pk_test_`)
   - **Secret key** (empieza con `sk_test_`)

### Paso 3: Configurar Webhooks

1. Dashboard → Developers → Webhooks
2. Click "Add endpoint"
3. URL: `https://tu-dominio.com/api/webhooks/stripe`
   - Para desarrollo local: usa [Stripe CLI](#stripe-cli-para-desarrollo-local)
4. Selecciona eventos:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `customer.created`
   - `customer.updated`
5. Copia el **Webhook Secret** (empieza con `whsec_`)

### Paso 4: Crear Archivo de Configuración de Stripe

Crear `src/lib/stripe.ts`:

```typescript
import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-12-15",
  typescript: true,
});

export const formatAmountForStripe = (amount: number): number => {
  return Math.round(amount * 100); // Stripe usa centavos
};

export const formatAmountFromStripe = (amount: number): number => {
  return amount / 100;
};
```

### Stripe CLI (para desarrollo local)

```bash
# Instalar Stripe CLI
# macOS
brew install stripe/stripe-cli/stripe

# Windows
scoop bucket add stripe https://github.com/stripe/scoop-stripe-cli.git
scoop install stripe

# Linux
wget https://github.com/stripe/stripe-cli/releases/download/v1.19.0/stripe_1.19.0_linux_x86_64.tar.gz
tar -xvf stripe_1.19.0_linux_x86_64.tar.gz
sudo mv stripe /usr/local/bin

# Login
stripe login

# Forward webhooks a localhost
stripe listen --forward-to localhost:3000/api/webhooks/stripe
# Guarda el webhook signing secret que te da
```

---

## 🎨 Configuración de Tailwind CSS

Ya debería estar instalado, pero vamos a personalizarlo:

Actualizar `tailwind.config.ts`:

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta MR.V
        brand: {
          red: "#FF0000",
          "red-vibrant": "#E31E24",
          "red-dark": "#C41E3A",
          black: "#000000",
          "black-soft": "#1A1A1A",
          white: "#FFFFFF",
          "white-soft": "#F5F5F5",
          "gray-medium": "#808080",
          "gray-dark": "#404040",
        },
      },
      fontFamily: {
        // Añade tu fuente personalizada aquí
        // sans: ['Inter', 'sans-serif'],
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-in",
        "slide-up": "slideUp 0.3s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
```

Actualizar `src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --brand-red: #ff0000;
  --brand-red-vibrant: #e31e24;
  --brand-red-dark: #c41e3a;
  --brand-black: #000000;
  --brand-black-soft: #1a1a1a;
}

body {
  background-color: var(--brand-black);
  color: white;
}

@layer components {
  .btn-primary {
    @apply bg-brand-red-vibrant hover:bg-brand-red-dark text-white font-semibold py-2 px-4 rounded transition-colors duration-300;
  }

  .btn-secondary {
    @apply bg-transparent border-2 border-brand-red-vibrant hover:bg-brand-red-vibrant text-brand-red-vibrant hover:text-white font-semibold py-2 px-4 rounded transition-all duration-300;
  }

  .card {
    @apply bg-brand-black-soft border border-brand-gray-dark rounded-lg p-6;
  }
}
```

---

## 🎬 Configuración de GSAP

### Paso 1: Instalación

```bash
# Ya instalado anteriormente, pero por si acaso:
npm install gsap @gsap/react
```

### Paso 2: Crear Utilidad GSAP

Crear `src/lib/gsap.ts`:

```typescript
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Registrar plugins
gsap.registerPlugin(ScrollTrigger);

export { gsap, useGSAP, ScrollTrigger };
```

### Paso 3: Ejemplo de Componente con Animación

Crear `src/components/animations/FadeInSection.tsx`:

```typescript
'use client'

import { useRef, type ReactNode } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'

interface FadeInSectionProps {
  children: ReactNode
  delay?: number
}

export function FadeInSection({ children, delay = 0 }: FadeInSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (!sectionRef.current) return

    gsap.fromTo(
      sectionRef.current,
      {
        opacity: 0,
        y: 50,
      },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        delay,
        ease: 'power2.out',
      }
    )
  }, [delay])

  return <div ref={sectionRef}>{children}</div>
}
```

---

## 🚂 Deploy en Railway

### Paso 1: Crear Cuenta en Railway

1. Ve a [https://railway.com](https://railway.com)
2. Regístrate con GitHub

### Paso 2: Crear Proyecto

```bash
# Opción 1: Desde Railway Dashboard
# 1. New Project → Deploy from GitHub repo
# 2. Selecciona tu repositorio
# 3. Railway detectará Next.js automáticamente

# Opción 2: Railway CLI (Alternativa)
npm install -g @railway/cli
railway login
railway init
railway up
```

### Paso 3: Agregar PostgreSQL

1. En tu proyecto de Railway
2. Click "+ New" → Database → PostgreSQL
3. Railway creará automáticamente una base de datos PostgreSQL 18
4. Copia la variable `DATABASE_URL` que Railway genera

### Paso 4: Configurar Variables de Entorno

En Railway Dashboard → Variables:

```env
# App
NODE_ENV=production
NEXT_PUBLIC_SITE_URL=https://tu-proyecto.railway.app

# Database (Railway lo genera automáticamente)
DATABASE_URI=${{Postgres.DATABASE_URL}}

# Payload
PAYLOAD_SECRET=genera-un-string-aleatorio-muy-largo-y-seguro

# Stripe
STRIPE_SECRET_KEY=sk_live_tu_clave_secreta
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_tu_clave_publica
STRIPE_WEBHOOK_SECRET=whsec_tu_webhook_secret

# Email (si usas Resend)
EMAIL_FROM=noreply@tu-dominio.com
RESEND_API_KEY=re_tu_api_key
```

### Paso 5: Configurar Dominio Personalizado (Opcional)

1. Railway Dashboard → Settings → Domains
2. Add domain
3. Sigue las instrucciones para configurar DNS

### Paso 6: Deploy

Railway hace auto-deploy con cada push a main:

```bash
git add .
git commit -m "Initial setup"
git push origin main
```

Railway automáticamente:

- Detecta Next.js
- Instala dependencias
- Ejecuta `npm run build`
- Inicia la aplicación
- Configura SSL

### Paso 7: Ejecutar Migraciones de Base de Datos

```bash
# Si necesitas ejecutar comandos manualmente en Railway
railway run npm run payload migrate:create
railway run npm run payload migrate
```

---

## 🔐 Variables de Entorno

Crear `.env.local` en la raíz (para desarrollo):

```env
# App
NODE_ENV=development
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Database
DATABASE_URI=postgresql://user:password@localhost:5432/mrv_ecommerce

# Payload CMS
PAYLOAD_SECRET=tu-secret-key-super-seguro-minimo-32-caracteres

# Stripe (Test Mode)
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email
EMAIL_FROM=dev@localhost
RESEND_API_KEY=re_...
```

Crear `.env.example` (para compartir en Git):

```env
# App
NODE_ENV=
NEXT_PUBLIC_SITE_URL=

# Database
DATABASE_URI=

# Payload CMS
PAYLOAD_SECRET=

# Stripe
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=

# Email
EMAIL_FROM=
RESEND_API_KEY=
```

Añadir a `.gitignore`:

```
.env.local
.env*.local
```

---

## 📝 Scripts de package.json

Actualizar `package.json`:

```json
{
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "payload migrate && next build",
    "start": "next start",
    "lint": "next lint",
    "payload": "payload",
    "generate:types": "payload generate:types",
    "migrate:create": "payload migrate:create",
    "migrate": "payload migrate",
    "stripe:webhooks": "stripe listen --forward-to localhost:3000/api/webhooks/stripe"
  }
}
```

---

## 🎯 Primeros Pasos Después del Setup

### 1. Iniciar el Proyecto

```bash
# Desarrollo
npm run dev

# El proyecto estará en:
# - Frontend: http://localhost:3000
# - Admin: http://localhost:3000/admin
```

### 2. Crear Usuario Admin

1. Navega a `http://localhost:3000/admin`
2. Completa el formulario de primer usuario (será admin)
3. Login al panel

### 3. Crear Contenido de Prueba

1. Sube algunas imágenes en Media
2. Crea categorías
3. Crea productos de prueba
4. Verifica que aparezcan en el frontend

### 4. Probar Stripe

```bash
# En una terminal separada, inicia el webhook listener
npm run stripe:webhooks

# Usa las tarjetas de prueba de Stripe:
# 4242 4242 4242 4242 - Éxito
# 4000 0000 0000 9995 - Declinada
```

---

## 🐛 Troubleshooting

### Error: "Cannot find module 'payload'"

```bash
npm install payload @payloadcms/db-postgres @payloadcms/next
```

### Error de Base de Datos

```bash
# Verifica que PostgreSQL esté corriendo
# macOS
brew services list

# Linux
sudo systemctl status postgresql

# Verifica la conexión
psql -U usuario -d mrv_ecommerce
```

### Error: "Module not found: Can't resolve '@gsap/react'"

```bash
npm install gsap @gsap/react
```

### Build Errors

```bash
# Limpia caché
rm -rf .next
npm run build
```

### Problemas con Turbopack

```bash
# Si hay problemas, puedes desactivar Turbopack temporalmente
npm run dev
# En vez de
npm run dev --turbopack
```

### Error de Tipos de TypeScript

```bash
# Regenera tipos de Payload
npm run generate:types
```

### Webhooks de Stripe no funcionan localmente

```bash
# Asegúrate de tener Stripe CLI corriendo
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Verifica que el webhook secret esté en .env.local
```

---

## ✅ Checklist de Setup Completo

- [ ] Node.js 20+ instalado
- [ ] Proyecto Next.js 16 creado
- [ ] Payload CMS configurado
- [ ] PostgreSQL 18 corriendo (local o Railway)
- [ ] Colecciones de Payload creadas (Users, Products, Categories, Orders, Media)
- [ ] Variables de entorno configuradas (.env.local)
- [ ] Stripe cuenta creada y API keys obtenidas
- [ ] Tailwind CSS personalizado con colores MR.V
- [ ] GSAP instalado y configurado
- [ ] Usuario admin creado
- [ ] Proyecto corriendo en `npm run dev`
- [ ] Panel admin accesible en /admin
- [ ] Railway proyecto creado (para deploy)
- [ ] PostgreSQL en Railway configurado
- [ ] Variables de entorno en Railway configuradas

---

## 🎓 Próximos Pasos

Después de completar este setup:

1. **Desarrollar componentes del frontend**
   - Header/Footer
   - ProductCard
   - Cart
   - Checkout

2. **Implementar lógica de negocio**
   - Gestión del carrito (Zustand)
   - Integración de pagos con Stripe
   - Webhooks

3. **Optimizar SEO**
   - Metadata en cada página
   - Sitemap dinámico
   - Schema markup

4. **Testing**
   - Unit tests
   - E2E tests con Playwright

5. **Deploy a producción en Railway**

---

## 📚 Recursos Útiles

- [Next.js 16 Docs](https://nextjs.org/docs)
- [Payload CMS Docs](https://payloadcms.com/docs)
- [Stripe API Reference](https://docs.stripe.com/api)
- [PostgreSQL 18 Docs](https://www.postgresql.org/docs/18/)
- [GSAP Docs](https://gsap.com/docs/v3/)
- [Railway Docs](https://docs.railway.com/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)

---

**¡Listo para empezar a construir! 🚀**

Si encuentras algún problema, revisa la sección de [Troubleshooting](#troubleshooting) o consulta la documentación oficial de cada tecnología.
