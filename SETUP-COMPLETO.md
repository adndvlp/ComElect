# 🚀 MrV E-commerce - Guía de Configuración Completa

## ✅ Estado del Proyecto

### Funcionalidades Implementadas

#### 🔐 Sistema de Autenticación

- ✅ Registro de usuarios (`/registro`)
- ✅ Inicio de sesión (`/login`)
- ✅ Cierre de sesión
- ✅ Autenticación con Payload CMS
- ✅ Sesiones con cookies HTTP-only
- ✅ Hook `useAuth` para gestionar estado de usuario

#### 💳 Sistema de Pagos con Stripe

- ✅ Integración completa con Stripe
- ✅ Checkout con Payment Elements
- ✅ Soporte para múltiples métodos de pago
- ✅ Proceso de pago en 3 pasos
- ✅ Página de confirmación de compra

#### 📦 Gestión de Órdenes

- ✅ Creación de órdenes para usuarios autenticados
- ✅ Creación de órdenes para invitados (guest checkout)
- ✅ Página de rastreo de pedidos (`/rastrear-pedido`)
- ✅ Dashboard de usuario con historial de órdenes (`/cuenta`)
- ✅ Estados de órdenes (pendiente, pagado, en proceso, enviado, entregado, etc.)

#### 🛒 Carrito de Compras

- ✅ Interfaz del carrito (`/carrito`)
- ✅ Actualización de cantidades
- ✅ Eliminación de productos
- ✅ Cálculo de subtotal, envío e impuestos
- ✅ Enlace directo a checkout

#### 🎨 UI/UX

- ✅ Diseño moderno con animaciones GSAP
- ✅ Paleta de colores de marca (#FF0000, #000000)
- ✅ Responsive design
- ✅ Loading states y feedback visual
- ✅ Transiciones suaves entre páginas

---

## 🏗️ Arquitectura Implementada

### Colecciones de Payload CMS

#### Users

- Email (único)
- Password (hasheado)
- firstName, lastName
- Role (admin, editor, customer)
- stripeCustomerId
- Addresses array

#### Orders

- orderNumber (auto-generado)
- **customer** (relación a Users) - opcional para invitados
- **guestEmail, guestName, guestPhone** - para compras sin cuenta
- items (array con productos, cantidad, precio)
- subtotal, shipping, tax, total
- shippingAddress, billingAddress
- status, paymentStatus
- stripePaymentIntentId
- trackingNumber

#### Products

- title, slug
- description (rich text)
- price, compareAtPrice
- sku, stock
- images (relación a Media)
- category (relación a Categories)
- seo metadata

#### Categories

- name, slug
- description
- image
- parent (para subcategorías)
- order

---

## 📋 Configuración Inicial

### 1. Variables de Entorno

Tu archivo `.env.local` ya está configurado:

```env
# App
NODE_ENV=development
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Database
DATABASE_URI=postgresql://andresitopacheco@localhost:5432/mrv_ecommerce

# Payload CMS
PAYLOAD_SECRET=0XbqbrdfT2gPUQIk4lzQwlvG0wOA7dlaf9G45DvgL6Y=

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51SsgTOBcxmp0XVu5u4DudHwksr5bz1DzLErSqqPkJkgWvkaRaAsgDZCoz7UtTRAHbCAdXMbRYTk4WMhZkS9lUUPm00VB2HUFG4
STRIPE_SECRET_KEY=sk_test_51SsgTOBcxmp0XVu5ngcexC2PjooaOoB5tXJeZXtrLjCCWOC9rSyprgVlX8Fx2WNGd9wmbvRVgUEZNSP4qlrDwGDW00OCeFdZSH
```

### 1.1 Almacenamiento de Imágenes en Cloudflare R2

Para evitar el almacenamiento efímero en Railway, las imágenes de Payload se guardan en Cloudflare R2 (compatible con S3).

Agrega estas variables al `.env.local` y al entorno de Railway:

```env
# Cloudflare R2 (S3-compatible)
R2_ENDPOINT=https://<accountid>.r2.cloudflarestorage.com
R2_BUCKET=<bucket-name>
R2_ACCESS_KEY_ID=<r2-access-key-id>
R2_SECRET_ACCESS_KEY=<r2-secret-access-key>

# Host público para servir imágenes (sin protocolo)
# Ejemplo: pub-<accountid>.r2.dev o media.example.com
NEXT_PUBLIC_MEDIA_HOSTNAME=<public-r2-hostname>
```

Configuración en Cloudflare:

- Crea un Bucket en R2 y genera Access Key + Secret.
- Habilita acceso público al bucket (Public Buckets) o configura un dominio en Cloudflare que apunte al bucket.
- Si usas Public Buckets, la URL será `https://pub-<accountid>.r2.dev/<bucket>/<key>` y el hostname para Next.js es `pub-<accountid>.r2.dev`.

Notas:

- En `payload.config.ts` se usa el plugin oficial `@payloadcms/plugin-cloud-storage` con el adaptador S3 apuntando a R2.
- Se deshabilita el almacenamiento local para la colección `media`.
- En `next.config.ts` se permite cargar imágenes desde el hostname definido en `NEXT_PUBLIC_MEDIA_HOSTNAME`.

En Railway:

- Define las mismas variables de entorno del bloque anterior.
- Como el almacenamiento del contenedor es efímero, no se usarán carpetas locales para imágenes.

### 2. Instalación de Dependencias

```bash
cd mrv-ecommerce
npm install
```

Las dependencias de Stripe ya están instaladas:

- `@stripe/stripe-js`
- `@stripe/react-stripe-js`
- `stripe` (server-side)

### 3. Base de Datos

Asegúrate de que PostgreSQL esté corriendo y la base de datos creada:

```bash
# Si no existe, crear la base de datos
psql -U andresitopacheco
CREATE DATABASE mrv_ecommerce;
```

### 4. Iniciar el Servidor de Desarrollo

```bash
npm run dev
```

El sitio estará disponible en: http://localhost:3000

---

## 🧪 Pruebas del Sistema

### Flujo de Compra como Invitado

1. **Ir a productos**: http://localhost:3000/productos
2. **Agregar productos al carrito** (nota: necesitas crear productos en el CMS primero)
3. **Ir al carrito**: http://localhost:3000/carrito
4. **Proceder al pago**: clic en "Proceder al Pago"
5. **Completar checkout**:
   - Paso 1: Información de contacto
   - Paso 2: Dirección de envío
   - Paso 3: Pago con Stripe
6. **Usar tarjeta de prueba de Stripe**:
   - Número: `4242 4242 4242 4242`
   - Fecha: Cualquier fecha futura
   - CVC: Cualquier 3 dígitos
   - ZIP: Cualquier código postal
7. **Rastrear pedido**: http://localhost:3000/rastrear-pedido
   - Ingresa el número de orden y email

### Flujo de Compra con Cuenta

1. **Crear cuenta**: http://localhost:3000/registro
2. **Iniciar sesión**: http://localhost:3000/login
3. **Comprar productos** (mismo flujo que invitado)
4. **Ver historial de órdenes**: http://localhost:3000/cuenta

---

## 🎯 Próximos Pasos

### 1. Crear Productos en Payload CMS

1. Ir al admin de Payload: http://localhost:3000/admin
2. Crear un usuario admin si no existe
3. Ir a **Products** → **Create New**
4. Llenar los campos:
   - Title: "Jersey Real Madrid Home"
   - Price: 1500
   - Stock: 10
   - Description: Descripción del producto
   - Subir imágenes
   - Seleccionar categoría
5. Guardar y publicar

### 2. Sincronizar Productos con Stripe

Para que los productos aparezcan en Stripe Dashboard, puedes:

**Opción A: Crear productos manualmente en Stripe Dashboard**

1. Ir a https://dashboard.stripe.com/test/products
2. Crear productos que coincidan con los de tu CMS
3. Copiar los `price_id` de Stripe

**Opción B: Crear productos programáticamente** (recomendado)

Crear un archivo: `scripts/sync-stripe-products.ts`

```typescript
import Stripe from "stripe";
import { getPayload } from "payload";
import config from "../payload.config";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

async function syncProducts() {
  const payload = await getPayload({ config });

  const products = await payload.find({
    collection: "products",
    limit: 100,
  });

  for (const product of products.docs) {
    // Create product in Stripe
    const stripeProduct = await stripe.products.create({
      name: product.title,
      description: product.description,
      images: product.images?.map((img: any) => img.url) || [],
      metadata: {
        payloadId: product.id,
      },
    });

    // Create price in Stripe
    const stripePrice = await stripe.prices.create({
      product: stripeProduct.id,
      unit_amount: Math.round(product.price * 100), // Convert to cents
      currency: "mxn",
    });

    // Update product in Payload with Stripe IDs
    await payload.update({
      collection: "products",
      id: product.id,
      data: {
        stripeProductId: stripeProduct.id,
        stripePriceId: stripePrice.id,
      },
    });

    console.log(`✅ Synced: ${product.title}`);
  }
}

syncProducts();
```

### 3. Integración de Webhooks de Stripe

Para recibir eventos de Stripe (pagos exitosos, fallidos, etc.):

1. **Crear endpoint de webhook**: `app/(frontend)/api/webhooks/stripe/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getPayload } from "payload";
import config from "@/payload.config";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err: any) {
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 },
    );
  }

  const payload = await getPayload({ config });

  // Handle the event
  switch (event.type) {
    case "payment_intent.succeeded":
      const paymentIntent = event.data.object;
      // Update order status
      await payload.update({
        collection: "orders",
        where: {
          stripePaymentIntentId: {
            equals: paymentIntent.id,
          },
        },
        data: {
          paymentStatus: "completed",
          status: "paid",
        },
      });
      break;

    case "payment_intent.payment_failed":
      // Handle failed payment
      break;
  }

  return NextResponse.json({ received: true });
}
```

2. **Configurar webhook en Stripe CLI** (para desarrollo):

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

O en Stripe Dashboard para producción.

---

## 📁 Estructura de Archivos Creados

```
mrv-ecommerce/
├── app/(frontend)/
│   ├── login/
│   │   └── page.tsx                     # Página de login
│   ├── registro/
│   │   └── page.tsx                     # Página de registro
│   ├── cuenta/
│   │   └── page.tsx                     # Dashboard de usuario
│   ├── checkout/
│   │   ├── page.tsx                     # Checkout principal
│   │   └── success/
│   │       └── page.tsx                 # Confirmación de compra
│   ├── rastrear-pedido/
│   │   └── page.tsx                     # Rastreo de pedidos
│   └── api/
│       ├── users/
│       │   ├── login/route.ts           # API: Login
│       │   ├── create/route.ts          # API: Registro
│       │   ├── logout/route.ts          # API: Logout
│       │   ├── me/route.ts              # API: Usuario actual
│       │   └── orders/route.ts          # API: Órdenes del usuario
│       ├── orders/
│       │   └── create/route.ts          # API: Crear orden
│       ├── create-payment-intent/
│       │   └── route.ts                 # API: Payment Intent
│       └── track-order/
│           └── route.ts                 # API: Rastrear orden
│
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── LoginClient.tsx          # Componente de login
│   │   │   ├── LoginClient.module.css
│   │   │   ├── RegistroClient.tsx       # Componente de registro
│   │   │   └── RegistroClient.module.css
│   │   ├── account/
│   │   │   ├── CuentaClient.tsx         # Dashboard de cuenta
│   │   │   └── CuentaClient.module.css
│   │   ├── checkout/
│   │   │   ├── CheckoutClient.tsx       # Checkout con Stripe
│   │   │   ├── CheckoutClient.module.css
│   │   │   ├── CheckoutSuccessClient.tsx
│   │   │   └── CheckoutSuccessClient.module.css
│   │   └── orders/
│   │       ├── RastrearPedidoClient.tsx # Rastreo de pedidos
│   │       └── RastrearPedidoClient.module.css
│   │
│   ├── hooks/
│   │   └── useAuth.ts                   # Hook de autenticación
│   │
│   └── lib/
│       └── stripe.ts                    # Configuración de Stripe
│
└── .env.local                           # Variables de entorno
```

---

## 🔗 URLs Importantes

### Frontend

- **Home**: http://localhost:3000
- **Productos**: http://localhost:3000/productos
- **Carrito**: http://localhost:3000/carrito
- **Checkout**: http://localhost:3000/checkout
- **Login**: http://localhost:3000/login
- **Registro**: http://localhost:3000/registro
- **Mi Cuenta**: http://localhost:3000/cuenta
- **Rastrear Pedido**: http://localhost:3000/rastrear-pedido

### Admin (Payload CMS)

- **Dashboard**: http://localhost:3000/admin
- **Productos**: http://localhost:3000/admin/collections/products
- **Órdenes**: http://localhost:3000/admin/collections/orders
- **Usuarios**: http://localhost:3000/admin/collections/users

### Stripe

- **Dashboard**: https://dashboard.stripe.com/test
- **Productos**: https://dashboard.stripe.com/test/products
- **Pagos**: https://dashboard.stripe.com/test/payments

---

## 🐛 Troubleshooting

### Error: "No se puede conectar a la base de datos"

```bash
# Verificar que PostgreSQL esté corriendo
psql -U andresitopacheco -d mrv_ecommerce
```

### Error: "Stripe keys inválidas"

- Verificar que las keys en `.env.local` sean correctas
- Asegurarse de usar las keys de TEST mode

### Error: "Cannot read property 'user' of undefined"

- Borrar cookies del navegador
- Cerrar sesión y volver a iniciar

### Carrito vacío en checkout

- Verificar que `localStorage` tenga items guardados
- Abrir DevTools → Application → Local Storage → Ver "cart"

---

## 📝 Notas Finales

### Sistema de Cuentas Implementado ✅

- Los usuarios pueden crear cuentas y ver su historial de órdenes
- Las compras se vinculan automáticamente a la cuenta del usuario
- Los invitados pueden comprar sin cuenta y rastrear con email + número de orden

### Próximas Mejoras Sugeridas

1. **Email transaccional**: Enviar confirmaciones por email
2. **Gestión de direcciones**: Guardar múltiples direcciones de envío
3. **Wishlist**: Lista de deseos para usuarios
4. **Reviews**: Sistema de reseñas de productos
5. **Cupones de descuento**: Sistema de códigos promocionales
6. **Notificaciones**: Push notifications para actualizaciones de órdenes

---

**Fecha de última actualización**: Enero 2026  
**Versión**: 1.0.0  
**Desarrollado con**: Next.js 16 + Payload CMS 3 + Stripe + PostgreSQL 18
