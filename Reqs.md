# 🛍️ Requerimientos de Ecommerce MR.V

## 📋 Información del Proyecto

**Nombre:** MR.V Ecommerce Platform  
**Tipo:** Plataforma de comercio electrónico completa  
**Fecha de creación:** Enero 2026  
**Stack Tecnológico:** Next.js 16 + Payload CMS 3 + PostgreSQL 18 + Stripe

---

## 🎨 Identidad de Marca

### Paleta de Colores Principal

**Colores Primarios:**

- Rojo principal: `#FF0000` / `#E31E24`
- Rojo oscuro (sombras): `#C41E3A`
- Negro: `#000000`
- Negro suave (UI): `#1A1A1A`

**Colores Secundarios:**

- Blanco: `#FFFFFF`
- Blanco suave: `#F5F5F5`
- Gris medio: `#808080`
- Gris oscuro: `#404040`

**Aplicación de Colores:**

- Fondo: `#000000` o `#1A1A1A`
- Acento principal: `#FF0000`
- Texto: `#FFFFFF`
- Botones activos: `#E31E24`
- Botones hover: `#C41E3A`
- Bordes/divisores: `#404040`

---

## 🏗️ Stack Tecnológico (Versiones Actualizadas - Enero 2026)

### Frontend

- **Next.js:** v16.1.3 (última versión estable)
  - Turbopack estable (bundler por defecto)
  - React 19.2
  - App Router
  - Server Components
  - Cache Components
- **TypeScript:** Última versión
- **Tailwind CSS:** v3.x
- **GSAP:** v3.14.2
- **React Hook Form:** Para manejo de formularios
- **Zod:** Validación de esquemas

### Backend & CMS

- **Payload CMS:** v3.72.0 (última versión)
  - Panel de administración incluido
  - API REST y GraphQL generadas automáticamente
  - TypeScript nativo
  - Integración directa con Next.js 16

### Base de Datos

- **PostgreSQL:** v18.1 (última versión)
  - Asynchronous I/O (AIO) para mejor performance
  - UUIDv7 nativo
  - Virtual generated columns

### Pagos

- **Stripe:** API v2025-12-15.clover (última versión)
  - Payment Intents
  - Webhooks
  - Customer Portal
  - Subscriptions (si aplica)

### Deploy & Infraestructura

- **Railway:** Plataforma de deployment
  - PostgreSQL managed database
  - Auto-deploy desde GitHub
  - SSL automático
  - Monitoreo incluido

---

## 📐 Estructura del Proyecto

```
mrv-ecommerce/
├── src/
│   ├── app/                          # Next.js 16 App Router
│   │   ├── (frontend)/              # Rutas públicas
│   │   │   ├── page.tsx             # Home
│   │   │   ├── productos/
│   │   │   │   ├── page.tsx         # Catálogo
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx     # Detalle de producto
│   │   │   ├── categorias/
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx     # Productos por categoría
│   │   │   ├── carrito/
│   │   │   │   └── page.tsx         # Carrito de compras
│   │   │   ├── checkout/
│   │   │   │   └── page.tsx         # Proceso de pago
│   │   │   ├── cuenta/              # Área de usuario
│   │   │   │   ├── page.tsx         # Dashboard
│   │   │   │   ├── pedidos/         # Historial de órdenes
│   │   │   │   └── perfil/          # Configuración de cuenta
│   │   │   ├── buscar/
│   │   │   │   └── page.tsx         # Búsqueda de productos
│   │   │   └── nosotros/
│   │   │       └── page.tsx         # Acerca de
│   │   ├── (auth)/                  # Rutas de autenticación
│   │   │   ├── login/
│   │   │   ├── registro/
│   │   │   └── recuperar-password/
│   │   ├── api/                     # API Routes
│   │   │   ├── webhooks/
│   │   │   │   └── stripe/
│   │   │   │       └── route.ts     # Webhook de Stripe
│   │   │   └── checkout/
│   │   │       └── route.ts         # Crear sesión de pago
│   │   ├── layout.tsx               # Layout raíz
│   │   ├── globals.css              # Estilos globales
│   │   └── not-found.tsx            # 404
│   │
│   ├── payload/                      # Payload CMS
│   │   ├── collections/             # Colecciones
│   │   │   ├── Products.ts          # Productos
│   │   │   ├── Categories.ts        # Categorías
│   │   │   ├── Orders.ts            # Órdenes
│   │   │   ├── Users.ts             # Usuarios
│   │   │   ├── Media.ts             # Archivos multimedia
│   │   │   └── Pages.ts             # Páginas estáticas
│   │   ├── globals/                 # Configuraciones globales
│   │   │   ├── Settings.ts          # Configuración del sitio
│   │   │   └── Navigation.ts        # Menús de navegación
│   │   ├── access/                  # Control de acceso
│   │   │   ├── isAdmin.ts
│   │   │   └── isAdminOrSelf.ts
│   │   └── hooks/                   # Hooks personalizados
│   │       ├── revalidateProduct.ts
│   │       └── syncStripeCustomer.ts
│   │
│   ├── components/                   # Componentes React
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── Navigation.tsx
│   │   ├── products/
│   │   │   ├── ProductCard.tsx
│   │   │   ├── ProductGrid.tsx
│   │   │   ├── ProductDetail.tsx
│   │   │   └── ProductFilters.tsx
│   │   ├── cart/
│   │   │   ├── CartItem.tsx
│   │   │   ├── CartSummary.tsx
│   │   │   └── CartDrawer.tsx
│   │   ├── checkout/
│   │   │   ├── CheckoutForm.tsx
│   │   │   └── PaymentForm.tsx
│   │   ├── ui/                      # Componentes UI reutilizables
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   └── Modal.tsx
│   │   └── animations/              # Componentes con GSAP
│   │       └── PageTransition.tsx
│   │
│   ├── lib/                          # Utilidades y configuración
│   │   ├── stripe.ts                # Configuración de Stripe
│   │   ├── payload.ts               # Cliente de Payload
│   │   ├── db.ts                    # Configuración de PostgreSQL
│   │   └── utils.ts                 # Funciones auxiliares
│   │
│   ├── hooks/                        # Custom React Hooks
│   │   ├── useCart.ts
│   │   ├── useAuth.ts
│   │   └── useProducts.ts
│   │
│   ├── types/                        # TypeScript Types
│   │   ├── product.ts
│   │   ├── cart.ts
│   │   ├── order.ts
│   │   └── user.ts
│   │
│   └── styles/                       # Estilos adicionales
│       └── animations.css           # Animaciones GSAP
│
├── public/                           # Archivos estáticos
│   ├── images/
│   ├── fonts/
│   └── favicon.ico
│
├── payload.config.ts                 # Configuración de Payload CMS
├── next.config.ts                    # Configuración de Next.js
├── tailwind.config.ts                # Configuración de Tailwind
├── tsconfig.json                     # Configuración de TypeScript
├── .env.local                        # Variables de entorno
├── .gitignore
├── package.json
└── README.md
```

---

## 🎯 Funcionalidades Principales

### 1. **Frontend Público**

#### 1.1 Página de Inicio

- Hero section con animaciones GSAP
- Productos destacados
- Categorías principales
- Testimonios/reviews
- Newsletter signup
- SEO optimizado con metadata de Next.js 16

#### 1.2 Catálogo de Productos

- Grid de productos con paginación
- Filtros por:
  - Categoría
  - Precio
  - Disponibilidad
  - Ordenar por (precio, popularidad, nuevos)
- Búsqueda en tiempo real
- Lazy loading de imágenes
- Infinite scroll opcional

#### 1.3 Detalle de Producto

- Galería de imágenes
- Información detallada:
  - Nombre
  - Precio
  - Descripción
  - Especificaciones
  - Stock disponible
- Selector de cantidad
- Botón "Agregar al carrito" con feedback visual
- Productos relacionados
- Reviews de clientes
- Share en redes sociales
- Schema markup para SEO

#### 1.4 Carrito de Compras

- Sidebar/drawer para vista rápida
- Página completa del carrito
- Actualizar cantidades
- Eliminar productos
- Cálculo de subtotal, envío e impuestos
- Cupones de descuento
- Persistencia en localStorage
- Sincronización con base de datos (usuarios autenticados)

#### 1.5 Proceso de Checkout

- Multi-step form:
  1. Información de envío
  2. Método de envío
  3. Pago (Stripe)
  4. Confirmación
- Validación en tiempo real
- Dirección de facturación
- Integración completa con Stripe:
  - Payment Intents
  - 3D Secure
  - Múltiples métodos de pago
- Página de confirmación
- Email de confirmación

#### 1.6 Cuenta de Usuario

- Dashboard personal
- Historial de pedidos con tracking
- Información de perfil
- Direcciones guardadas
- Métodos de pago guardados (Stripe)
- Wishlist (opcional)

### 2. **Panel de Administración (Payload CMS)**

#### 2.1 Gestión de Productos

- CRUD completo de productos
- Upload de imágenes (múltiples por producto)
- Editor rich text para descripciones
- Campos personalizados:
  - SKU
  - Precio
  - Precio con descuento
  - Stock
  - Peso/dimensiones
  - SEO (meta title, description)
- Productos en draft/publicados
- Duplicar productos
- Importación/exportación CSV

#### 2.2 Gestión de Categorías

- Estructura jerárquica (categorías y subcategorías)
- Imágenes de categoría
- Descripciones
- URL slug personalizable
- Orden personalizado

#### 2.3 Gestión de Órdenes

- Vista de todas las órdenes
- Estados:
  - Pendiente
  - Pagada
  - En proceso
  - Enviada
  - Entregada
  - Cancelada
  - Reembolsada
- Detalles completos:
  - Productos
  - Cliente
  - Dirección de envío
  - Método de pago
  - Estado de pago (Stripe)
- Actualización de tracking
- Generación de facturas PDF
- Búsqueda y filtros avanzados

#### 2.4 Gestión de Usuarios

- Roles:
  - Admin (acceso total)
  - Editor (productos y órdenes)
  - Cliente (solo frontend)
- Permisos granulares con Payload access control
- Ver información de clientes
- Historial de compras por cliente
- Sincronización con Stripe Customers

#### 2.5 Configuración del Sitio

- Información general:
  - Nombre del sitio
  - Logo
  - Favicon
  - Información de contacto
- Configuración de envío:
  - Zonas de envío
  - Tarifas
  - Envío gratis a partir de X cantidad
- Configuración de impuestos
- Políticas (términos, privacidad, devoluciones)
- Redes sociales

#### 2.6 Media Library

- Upload de imágenes
- Organización en carpetas
- Transformación automática de imágenes
- Alt text para SEO
- Integración con Next.js Image

#### 2.7 Analytics y Reportes

- Dashboard con métricas clave:
  - Ventas del día/semana/mes
  - Productos más vendidos
  - Nuevos clientes
  - Tasa de conversión
- Exportación de reportes
- Integración con Google Analytics 4 (opcional)

### 3. **Integraciones**

#### 3.1 Stripe

- Payment Intents API
- Webhooks para:
  - payment_intent.succeeded
  - payment_intent.payment_failed
  - customer.created
  - customer.updated
- Customer Portal
- Stripe Dashboard link
- Test mode / Production mode
- Manejo de errores y reintentos

#### 3.2 Email

- Transaccional:
  - Confirmación de orden
  - Actualización de envío
  - Reset de password
- Provider sugerido:
  - Resend
  - SendGrid
  - Mailgun
- Templates con React Email

#### 3.3 Storage de Archivos

- Railway volumes para uploads
- O alternativa:
  - Cloudinary
  - AWS S3
  - Vercel Blob

---

## 🔒 Seguridad y Autenticación

### Autenticación

- Payload Authentication integrado
- JWT tokens
- Refresh tokens
- Password hashing con bcrypt
- Rate limiting en login
- 2FA (opcional, futuro)

### Protección de Rutas

- Middleware de Next.js 16
- Server-side authentication checks
- Protected API routes
- CSRF protection

### Seguridad de Datos

- Validación en cliente y servidor
- Sanitización de inputs
- SQL injection protection (PostgreSQL con Payload ORM)
- XSS protection
- Variables de entorno seguras
- HTTPS obligatorio (Railway)

---

## 🚀 Performance y SEO

### Performance

- Server Components por defecto
- Static Generation para páginas de producto
- Incremental Static Regeneration (ISR)
- Image optimization con next/image
- Code splitting automático
- Turbopack para builds rápidos
- Lazy loading de componentes
- Caché de Payload CMS
- PostgreSQL 18 con AIO para queries rápidos

### SEO

- Metadata API de Next.js 16
- Dynamic sitemap.xml
- robots.txt
- Open Graph tags
- Twitter Cards
- Schema.org markup (Product, BreadcrumbList)
- URLs amigables
- Alt text en imágenes
- Canonical URLs
- Redirects 301/302

---

## 📱 Responsive Design

- Mobile-first approach
- Breakpoints:
  - Mobile: < 640px
  - Tablet: 640px - 1024px
  - Desktop: > 1024px
- Touch-friendly UI
- Hamburger menu en mobile
- Swipeable carousel para productos

---

## 🎭 Animaciones (GSAP)

### Áreas con Animaciones

- Page transitions
- Hero section de home
- Product card hover effects
- Scroll-triggered animations
- Cart drawer open/close
- Product image gallery
- Loading states
- Micro-interactions en botones

### Consideraciones

- Performance-first
- Respeto por `prefers-reduced-motion`
- Animaciones sutiles, no exageradas
- ScrollTrigger para scroll animations

---

## 🧪 Testing (Opcional pero Recomendado)

### Unit Tests

- Jest
- React Testing Library

### E2E Tests

- Playwright o Cypress
- Flujo completo de compra
- Autenticación
- Checkout

---

## 📊 Monitoreo y Analytics

### Railway Monitoring

- Logs en tiempo real
- CPU/RAM usage
- Database metrics
- Alertas por email/Slack

### Error Tracking

- Sentry (recomendado)
- Captura de errores frontend y backend
- Source maps

### Analytics

- Google Analytics 4
- Meta Pixel (Facebook/Instagram)
- Métricas de conversión

---

## 🔄 CI/CD

### Workflow

1. Push a GitHub
2. Railway auto-deploy
3. Build con Turbopack
4. Database migrations automáticas
5. Deploy
6. Healthcheck

### Environments

- Development (local)
- Staging (Railway)
- Production (Railway)

---

## 💾 Base de Datos - Esquema Principal

### Collections de Payload CMS

#### Products

```typescript
{
  title: string
  slug: string (auto-generated)
  description: richText
  price: number
  compareAtPrice?: number
  sku: string
  images: relationship to Media[]
  category: relationship to Categories
  stock: number
  isActive: boolean
  weight?: number
  dimensions?: object
  variants?: array (size, color, etc)
  seo: {
    title: string
    description: string
    keywords: string[]
  }
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### Categories

```typescript
{
  name: string
  slug: string
  description?: string
  image?: relationship to Media
  parent?: relationship to Categories (self)
  order: number
  seo: object
}
```

#### Orders

```typescript
{
  orderNumber: string (auto-generated)
  customer: relationship to Users
  items: array {
    product: relationship to Products
    quantity: number
    price: number
  }
  subtotal: number
  shipping: number
  tax: number
  total: number
  shippingAddress: object
  billingAddress: object
  status: enum
  paymentStatus: enum
  stripePaymentIntentId: string
  trackingNumber?: string
  notes?: string
  createdAt: timestamp
  updatedAt: timestamp
}
```

#### Users

```typescript
{
  email: string (unique)
  password: string (hashed)
  firstName: string
  lastName: string
  role: enum [admin, editor, customer]
  stripeCustomerId?: string
  addresses: array
  phone?: string
  createdAt: timestamp
  lastLogin: timestamp
}
```

#### Media

```typescript
{
  filename: string
  mimeType: string
  filesize: number
  width?: number
  height?: number
  alt: string
  url: string
}
```

### Índices PostgreSQL

- Products: slug, category, isActive
- Orders: orderNumber, customer, status, createdAt
- Users: email
- Media: filename

---

## 🌐 Variables de Entorno

```env
# App
NODE_ENV=development
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Database
DATABASE_URI=postgresql://user:password@host:port/database

# Payload CMS
PAYLOAD_SECRET=your-secret-key-here

# Stripe
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email
EMAIL_FROM=noreply@mrv.com
RESEND_API_KEY=re_...

# Railway
RAILWAY_ENVIRONMENT=production
```

---

## 📦 Dependencias Principales

```json
{
  "dependencies": {
    "next": "^16.1.3",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "payload": "^3.72.0",
    "@payloadcms/db-postgres": "^3.x",
    "@payloadcms/next": "^3.x",
    "@payloadcms/richtext-lexical": "^3.x",
    "@stripe/stripe-js": "^4.x",
    "stripe": "latest",
    "gsap": "^3.14.2",
    "@gsap/react": "^2.1.2",
    "tailwindcss": "^3.x",
    "react-hook-form": "^7.x",
    "zod": "^3.x",
    "pg": "^8.x",
    "resend": "^4.x",
    "zustand": "^4.x"
  },
  "devDependencies": {
    "@types/react": "^19.x",
    "@types/node": "^22.x",
    "typescript": "^5.x",
    "eslint": "^9.x",
    "prettier": "^3.x"
  }
}
```

---

## 📝 Notas de Implementación

### Prioridades de Desarrollo

**Fase 1 - MVP (4-6 semanas):**

1. Setup del proyecto (Next.js 16 + Payload 3 + PostgreSQL 18)
2. Configuración de Railway
3. Modelos básicos (Products, Categories, Users)
4. Frontend básico (Home, Catalog, Product Detail)
5. Carrito de compras
6. Integración básica de Stripe
7. Panel de admin funcional

**Fase 2 - Funcionalidades Completas (3-4 semanas):**

1. Sistema de órdenes completo
2. Emails transaccionales
3. Gestión avanzada de usuarios
4. Filtros y búsqueda
5. SEO optimization
6. Animaciones GSAP

**Fase 3 - Optimización y Extras (2-3 semanas):**

1. Performance optimization
2. Testing
3. Analytics
4. Documentación
5. Features adicionales (reviews, wishlist, etc)

### Mejores Prácticas

1. **Código:**
   - TypeScript strict mode
   - ESLint + Prettier
   - Convenciones de naming consistentes
   - Comentarios en código complejo
   - Git flow: feature branches

2. **Performance:**
   - Minimizar client-side JavaScript
   - Usar Server Components donde sea posible
   - Optimizar imágenes automáticamente
   - Implementar caching estratégico

3. **Seguridad:**
   - Nunca exponer API keys
   - Validar todos los inputs
   - Usar HTTPS siempre
   - Rate limiting en APIs públicas
   - Actualizaciones regulares de dependencias

4. **UX:**
   - Loading states en todas las acciones
   - Error handling user-friendly
   - Confirmaciones para acciones destructivas
   - Feedback visual inmediato
   - Accesibilidad (ARIA labels, keyboard navigation)

---

## 🎨 Guía de Diseño UI

### Tipografía

- Fuente primaria: (Por definir - sugerencia: Inter, Poppins o similar moderna)
- Tamaños responsivos con clamp()

### Componentes Clave

- Botones con estados hover/active/disabled
- Cards con sombra sutil
- Forms con validación visual
- Modals centrados
- Toast notifications

### Animaciones

- Duración estándar: 300ms
- Easing: easeInOut para la mayoría
- Micro-interactions en hover
- Page transitions suaves

---

## 🔮 Roadmap Futuro (Post-Launch)

1. **Multi-idioma** (i18n)
2. **Multi-moneda**
3. **Progressive Web App (PWA)**
4. **Programa de lealtad/puntos**
5. **Reviews y ratings de productos**
6. **Wishlist**
7. **Comparador de productos**
8. **Notificaciones push**
9. **Chat en vivo**
10. **Integración con marketplaces** (Amazon, MercadoLibre)
11. **Subscripciones recurrentes**
12. **Venta en preventa (pre-orders)**
13. **Bundles/paquetes de productos**
14. **Descuentos por volumen**
15. **Integración con ERPs**

---

## 📚 Recursos y Documentación

### Documentación Oficial

- [Next.js 16 Docs](https://nextjs.org/docs)
- [Payload CMS Docs](https://payloadcms.com/docs)
- [Stripe API Docs](https://docs.stripe.com/api)
- [PostgreSQL 18 Docs](https://www.postgresql.org/docs/18/)
- [GSAP Docs](https://gsap.com/docs/v3/)
- [Railway Docs](https://docs.railway.com/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)

### Comunidades

- [Next.js Discord](https://nextjs.org/discord)
- [Payload CMS Discord](https://discord.com/invite/payload)
- [Stripe Discord](https://discord.com/invite/stripe)

---

## ✅ Checklist Pre-Launch

- [ ] Todas las páginas tienen metadata SEO
- [ ] Sitemap.xml generado
- [ ] robots.txt configurado
- [ ] Imágenes optimizadas
- [ ] Performance > 90 en Lighthouse
- [ ] Tests E2E pasando
- [ ] Stripe en modo producción
- [ ] Variables de entorno de producción configuradas
- [ ] Backups automáticos de base de datos configurados
- [ ] Monitoring y alertas activos
- [ ] SSL configurado
- [ ] Políticas legales publicadas (Términos, Privacidad, Devoluciones)
- [ ] Email transaccional funcionando
- [ ] Google Analytics configurado
- [ ] Formularios de contacto funcionando
- [ ] 404 y páginas de error personalizadas
- [ ] Mobile responsive verificado
- [ ] Accesibilidad verificada (WCAG)

---

**Última actualización:** Enero 2026  
**Versiones de tecnologías:**

- Next.js: 16.1.3
- Payload CMS: 3.72.0
- PostgreSQL: 18.1
- Stripe API: 2025-12-15.clover
- GSAP: 3.14.2
