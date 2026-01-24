# Investigación y Plan de Implementación: Sistema de Pagos

## Fecha: 24 de Enero, 2026

---

## 1. Situación Actual

### Implementación de Stripe Existente

Tu aplicación actualmente usa **Stripe** con la siguiente configuración:

#### Características Implementadas:

- ✅ Integración con Stripe API v2025-12-15
- ✅ Payment Intents para procesar pagos
- ✅ Sincronización automática de productos con Stripe
- ✅ Dos métodos de pago:
  - **Usuarios autenticados**: Tarjeta + Transferencia SPEI (customer_balance)
  - **Usuarios invitados**: Solo tarjeta

#### Archivos Clave:

- `/src/lib/stripe.ts` - Cliente de Stripe
- `/app/(frontend)/api/create-payment-intent/route.ts` - Creación de intenciones de pago
- `/src/payload/hooks/syncStripeProduct.ts` - Sincronización de productos
- `/src/components/checkout/CheckoutClient.tsx` - UI de checkout

---

## 2. Cómo Funciona Stripe (Investigación)

### ¿Stripe Proporciona Cuenta para Transferencias?

**Respuesta: SÍ**, Stripe tiene varias opciones:

#### Opción A: Stripe Connect (Recomendado para Negocios)

- Stripe te proporciona una cuenta "conectada"
- Los pagos van directamente a tu Stripe Balance
- Puedes retirar a tu banco cuando quieras
- **Comisiones**: ~3.6% + $3 MXN por transacción exitosa en México
- **Ventajas**:
  - PCI compliance automático
  - Protección contra fraudes
  - Disputas manejadas por Stripe
  - Reportes automáticos

#### Opción B: Transferencia SPEI con Stripe

- Stripe genera un CLABE temporal para cada pago
- El cliente transfiere a esa CLABE
- Stripe verifica y te deposita (- comisión)
- **Comisiones**: ~1.5% para SPEI
- **Ya implementado en tu app** (línea 76-84 de `create-payment-intent/route.ts`)

#### Opción C: Cuenta Bancaria Propia (Sistema Manual)

- Mostrar tu CLABE directamente al cliente
- Cliente hace transferencia
- **TÚ verificas manualmente** el pago
- **Comisiones**: Solo las de tu banco ($0-5 MXN)
- **Desventajas**:
  - Mucho trabajo manual
  - Sin protección contra fraudes
  - Sin automatización
  - Difícil escalar

---

## 3. Análisis de Opciones

### Comparación

| Característica        | Stripe SPEI (Actual) | Cuenta Bancaria Propia |
| --------------------- | -------------------- | ---------------------- |
| **Comisión**          | ~1.5%                | ~$0-5 MXN              |
| **Automatización**    | ✅ Total             | ❌ Manual              |
| **Verificación**      | ✅ Automática        | ❌ Manual              |
| **Seguridad**         | ✅ Alta              | ⚠️ Media               |
| **PCI Compliance**    | ✅ Incluido          | ❌ Tu responsabilidad  |
| **Disputas**          | ✅ Manejadas         | ❌ Tú las manejas      |
| **Tiempo desarrollo** | ✅ Ya implementado   | ⚠️ 2-3 días            |
| **Escalabilidad**     | ✅ Excelente         | ❌ Pobre               |

### Recomendación

**Mantener Stripe con SPEI** por:

1. Ya está implementado y funcionando
2. Automatización completa
3. Seguridad y compliance
4. La comisión de 1.5% vale la pena vs. el trabajo manual
5. Profesionalismo y confianza del cliente

**PERO** si quieres reducir costos iniciales:

- Implementar sistema híbrido con opción de "Transferencia Directa"
- Mostrar tu CLABE solo cuando el cliente lo seleccione
- Marcar orden como "pendiente" hasta verificación manual

---

## 4. Plan de Implementación: Sistema Híbrido (SI LO QUIERES)

### Fase 1: Agregar Método de Pago "Transferencia Directa"

#### 4.1. Crear Global de Configuración de Pagos

**Archivo**: `src/payload/globals/PaymentSettings.ts`

```typescript
import type { GlobalConfig } from "payload";

export const PaymentSettings: GlobalConfig = {
  slug: "payment-settings",
  label: "Configuración de Pagos",
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "bankTransfer",
      type: "group",
      label: "Transferencia Bancaria Directa",
      fields: [
        {
          name: "enabled",
          type: "checkbox",
          label: "Habilitar Transferencia Directa",
          defaultValue: false,
        },
        {
          name: "bankName",
          type: "text",
          label: "Nombre del Banco",
          admin: {
            condition: (data) => data.bankTransfer?.enabled,
          },
        },
        {
          name: "clabe",
          type: "text",
          label: "CLABE Interbancaria (18 dígitos)",
          admin: {
            condition: (data) => data.bankTransfer?.enabled,
          },
        },
        {
          name: "accountHolder",
          type: "text",
          label: "Titular de la Cuenta",
          admin: {
            condition: (data) => data.bankTransfer?.enabled,
          },
        },
        {
          name: "instructions",
          type: "textarea",
          label: "Instrucciones para el Cliente",
          admin: {
            condition: (data) => data.bankTransfer?.enabled,
          },
        },
      ],
    },
  ],
};
```

**Registrar en** `payload.config.ts`:

```typescript
import { PaymentSettings } from "./src/payload/globals/PaymentSettings";

export default buildConfig({
  // ...
  globals: [SiteSettings, AboutPage, RestauracionPage, PaymentSettings],
  // ...
});
```

#### 4.2. Crear Migración para payment_settings

```bash
npm run migrate:create
```

Esto generará automáticamente la tabla `payment_settings`.

#### 4.3. Modificar Orders Collection

**Agregar campo** `paymentMethod` en `src/payload/collections/Orders.ts`:

```typescript
{
  name: "paymentMethod",
  type: "select",
  label: "Método de Pago",
  options: [
    { label: "Stripe (Tarjeta)", value: "stripe_card" },
    { label: "Stripe SPEI", value: "stripe_spei" },
    { label: "Transferencia Directa", value: "bank_transfer" },
  ],
  required: true,
},
{
  name: "paymentProof",
  type: "upload",
  label: "Comprobante de Pago",
  relationTo: "media",
  admin: {
    condition: (data) => data.paymentMethod === "bank_transfer",
  },
},
```

#### 4.4. Actualizar CheckoutClient

Agregar opción de selección de método de pago:

```typescript
const [paymentMethod, setPaymentMethod] = useState<"stripe" | "bank_transfer">(
  "stripe",
);

// Si selecciona bank_transfer:
// 1. Mostrar datos bancarios del global
// 2. Crear orden con status "pending_payment"
// 3. Enviar email con instrucciones
// 4. Cliente sube comprobante
// 5. Admin verifica y aprueba
```

### Fase 2: Flujo de Verificación Manual

#### 2.1. API Endpoint para Subir Comprobante

**Archivo**: `app/(frontend)/api/orders/upload-proof/route.ts`

```typescript
// Permite al cliente subir comprobante de pago
// Actualiza orden a "pending_verification"
```

#### 2.2. Dashboard Admin para Verificar Pagos

En Payload Admin, agregar custom view para:

- Ver órdenes pendientes de verificación
- Visualizar comprobante
- Aprobar/Rechazar pago
- Cambiar status de orden

---

## 5. Consideraciones Importantes (Lecciones de Migraciones)

### 🚨 PROCESO SEGURO PARA CAMBIOS EN PRODUCCIÓN

#### Paso 1: Desarrollo Local

```bash
# 1. Crear cambios en código
# 2. Generar migración
npm run migrate:create

# 3. Probar migración localmente
npm run migrate

# 4. Verificar que funcione
npm run dev
```

#### Paso 2: Commit y Push

```bash
git add .
git commit -m "feat: Add bank transfer payment method"
git push
```

#### Paso 3: Railway Deployment

- Railway detecta el push
- Ejecuta `npm run build` (genera importMap)
- Ejecuta `npm run migrate || true` (corre migraciones)
- Inicia app con `npm start`

### ⚠️ Checklist Pre-Deploy

- [ ] Migración probada localmente
- [ ] Variables de entorno configuradas en Railway
- [ ] Backup de base de datos de producción
- [ ] Plan de rollback documentado
- [ ] Monitoreo de logs de Railway activo

### 📋 Variables de Entorno Necesarias (Nuevas)

Si implementas transferencia directa, NO necesitas nuevas variables (todo en DB).

Si mantienes solo Stripe:

```env
STRIPE_SECRET_KEY=sk_live_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
```

---

## 6. Recomendación Final

### Para Empezar (0-100 ventas/mes):

**Usar Stripe SPEI actual**

- Ya funciona
- Profesional
- Seguro
- La comisión de 1.5% es mínima vs. el valor

### Para Escalar (100+ ventas/mes):

**Mantener Stripe + Agregar Transferencia Directa**

- Ofrecer ambas opciones
- Clientes eligen según preferencia
- Reduces comisiones en ventas grandes
- Mantienes automatización para ventas pequeñas

### Si Quieres Mínimas Comisiones Ahora:

**Implementar sistema híbrido** (plan arriba)

- ~2-3 días de desarrollo
- Requiere verificación manual
- Bueno para empezar con bajo volumen

---

## 7. Siguientes Pasos

### Opción A: Mantener Stripe (RECOMENDADO)

1. ✅ Ya está funcionando
2. Configurar cuenta de Stripe en producción
3. Conectar cuenta bancaria en Stripe Dashboard
4. Activar pagos SPEI en Stripe
5. Listo para recibir pagos

### Opción B: Implementar Sistema Híbrido

1. Crear `PaymentSettings` global
2. Generar migración
3. Actualizar `Orders` collection
4. Modificar `CheckoutClient`
5. Crear API para comprobantes
6. Probar localmente
7. Deploy a Railway
8. Configurar datos bancarios en admin

---

## 8. Costos Comparativos (100 ventas de $1000 MXN)

| Método                    | Comisión Total   | Trabajo Manual | Total Real       |
| ------------------------- | ---------------- | -------------- | ---------------- |
| **Stripe Tarjeta**        | $3,600 (3.6%)    | 0 horas        | $3,600           |
| **Stripe SPEI**           | $1,500 (1.5%)    | 0 horas        | $1,500           |
| **Transferencia Directa** | $500 (bank fees) | ~10 horas      | $500 + tu tiempo |

**Tu tiempo vale**: Si verificar manualmente cada pago te toma 6 minutos:

- 100 ventas = 10 horas
- A $500/hora = $5,000 MXN de tu tiempo
- **Total real: $5,500 vs. $1,500 con Stripe SPEI**

---

## Conclusión

**Mantén Stripe**. Ya tienes todo implementado y funcionando. La comisión de 1.5% para SPEI es mínima comparada con el valor de tu tiempo y la profesionalidad del sistema.

Si en el futuro quieres agregar transferencia directa para ventas grandes (+$5000 MXN), entonces implementa el sistema híbrido.

---

## Comandos Útiles

```bash
# Ver logs de Railway en tiempo real
railway logs --tail

# Conectar a DB de producción
railway connect postgres

# Ejecutar migraciones manualmente
railway run npm run migrate

# Rollback migración (si algo sale mal)
railway run npm run migrate:down
```

---

**Documento creado**: 24 Enero 2026  
**Última actualización**: 24 Enero 2026  
**Estado**: ✅ Investigación completa - Pendiente decisión de implementación
