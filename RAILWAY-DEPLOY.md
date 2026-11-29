# Deployment en Railway - MR.V E-commerce

## 🚀 Pasos para Desplegar

### 1. Preparación Previa

- ✅ Errores de TypeScript corregidos
- ✅ `.npmrc` configurado con `legacy-peer-deps=true`
- ✅ `railway.json` creado con configuración de build

### 2. Base de Datos PostgreSQL en Railway

1. Ve a [railway.app](https://railway.app) y crea una cuenta
2. Crea un nuevo proyecto: **"New Project"**
3. Selecciona **"Provision PostgreSQL"**
4. Railway creará automáticamente la base de datos
5. Ve a la pestaña **"Variables"** de PostgreSQL y copia:
   - `DATABASE_URL` (se genera automáticamente)

### 3. Desplegar la Aplicación

1. En el mismo proyecto, click en **"New Service"** → **"GitHub Repo"**
2. Conecta tu repositorio GitHub
3. Railway detectará automáticamente que es Next.js

### 4. Variables de Entorno Requeridas

En la pestaña **"Variables"** del servicio de la app, agrega:

```bash
# Database (copia de tu servicio PostgreSQL)
DATABASE_URI=${{Postgres.DATABASE_URL}}

# Site URL (Railway te da un dominio automático)
APP_URL=https://tu-app.up.railway.app

# Payload CMS
PAYLOAD_SECRET=tu-secret-super-seguro-aqui-min-32-chars

# Stripe (producción). Usa PAYMENT_PROVIDER=none para iniciar sin cobros.
PAYMENT_PROVIDER=stripe
STRIPE_PUBLISHABLE_KEY=pk_live_xxx
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# O Stripe (test)
STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# Correo para compras invitadas
SMTP_URL=smtps://usuario:contrasena@smtp.example.com:465
MAIL_FROM=pedidos@example.com

# Node
NODE_ENV=production
```

### 5. Configurar Build Command

Railway debería detectar automáticamente, pero si no:

**Settings → Deploy:**

- **Build Command:** `npm install --legacy-peer-deps && npm run build`
- **Start Command:** `npm start`

### 6. Dominio Custom (Opcional)

1. Ve a **"Settings"** → **"Domains"**
2. Click en **"Generate Domain"** (Railway te da uno gratis)
3. O conecta tu dominio custom
4. Actualiza `APP_URL` con el nuevo dominio HTTPS

### 7. Webhooks de Stripe (Después del deploy)

1. Ve a [Stripe Dashboard → Webhooks](https://dashboard.stripe.com/webhooks)
2. Click **"Add endpoint"**
3. URL: `https://tu-app.up.railway.app/api/v1/commerce/webhooks/stripe`
4. Eventos a escuchar:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `payment_intent.processing`
   - `payment_intent.canceled`
   - `charge.refunded`
5. Copia el **Signing Secret** y actualiza `STRIPE_WEBHOOK_SECRET`

### 8. Migraciones de Base de Datos

Ejecuta `npm run migrate` en la base del entorno antes de arrancar la nueva versión.

Si necesitas ejecutarlas manualmente:

1. Ve a tu servicio en Railway
2. Click en **"Shell"** (terminal)
3. Ejecuta: `npm run migrate`

### 9. Crear Usuario Admin

Después del primer deploy:

1. Genera un código aleatorio con `openssl rand -hex 32` y configura `BOOTSTRAP_CODE`. Configura `BOOTSTRAP_EXPIRES_AT` con la fecha y hora UTC de vencimiento en formato ISO 8601.
2. Ve a `https://tu-app.up.railway.app/admin` y crea la primera cuenta con ese código.
3. Retira las dos variables de instalación tras crear la cuenta.

### Checkout y reservas

Los importes de catálogo y envío ya incluyen el IVA aplicable. El valor inicial es 16 % para la venta ordinaria en México y para el envío que cobra la misma tienda como parte de esa venta. El valor del envío se muestra por separado. Confirma que la operación de la tienda corresponde a ese caso y cambia las tasas desde Ajustes del sitio cuando aplique otra regla. [LIVA, artículos 1 y 12](https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf), [LFPC, artículo 7 Bis](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPC.pdf#page=3).

La reserva dura 60 minutos por defecto. El proceso web consulta las reservas vencidas cada minuto. Cuando Stripe sigue procesando, el pedido muestra «Pago por verificar» y conserva sus unidades reservadas.

El CI simula Stripe para probar el webhook, los reintentos y la concurrencia con PostgreSQL. Para verificar un cobro y una cancelación en el sandbox, apunta `COMMERCE_TEST_DATABASE` a una base local desechable con las migraciones ya ejecutadas y carga las claves `sk_test_` y `pk_test_` en el entorno. Ejecuta `STRIPE_SANDBOX_SMOKE=1 npm test -- tests/checkout-stripe-sandbox.test.ts`. [Tarjetas y métodos de prueba de Stripe](https://docs.stripe.com/testing).

## 🔧 Problemas Comunes

### Build Falla con Error de Dependencias

- **Solución:** Verifica que `.npmrc` existe con `legacy-peer-deps=true`

### Error de Migraciones

- **Solución:** Verifica que `DATABASE_URI` está correctamente configurado
- Formato: `postgresql://user:password@host:port/database`

### Error 500 en Producción

- **Solución:** Revisa los logs en Railway Dashboard
- Verifica que todas las variables de entorno están configuradas

### Imágenes no se Cargan

- **Solución:** Verifica que `NEXT_PUBLIC_SITE_URL` está configurado correctamente
- Las imágenes se sirven desde `/api/media`

## 📊 Monitoreo

- **Logs:** Railway Dashboard → Tu servicio → "Deployments" → Click en el deploy
- **Métricas:** Railway muestra uso de CPU, RAM y ancho de banda
- **Database:** PostgreSQL service muestra conexiones activas

## 🔄 Re-deploys

Railway hace auto-deploy en cada push a la rama configurada (main por defecto).

Para forzar un re-deploy:

1. Settings → Redeploy

## 💰 Costos

- **Starter Plan:** $5/mes
- **Hobby Plan:** $20/mes (recomendado)
- Incluye:
  - PostgreSQL
  - 500 horas de ejecución
  - 100GB ancho de banda

## ✅ Checklist Final

- [ ] PostgreSQL provisionado
- [ ] Todas las variables de entorno configuradas
- [ ] Build exitoso
- [ ] Dominio asignado
- [ ] `NEXT_PUBLIC_SITE_URL` actualizado con dominio real
- [ ] Webhooks de Stripe configurados
- [ ] Usuario admin creado
- [ ] Productos de prueba subidos
- [ ] Prueba de checkout completa

---

**¡Listo para producción! 🎉**
