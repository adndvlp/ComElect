# Pochtlan ComElect — Software Design Document (SDD)

| Campo | Valor |
|---|---|
| Proyecto | Pochtlan ComElect |
| Suite | Pochtlan — aplicaciones empresariales |
| Identificador técnico propuesto | `comelect` (repositorio e imagen de contenedor; pendiente de validación) |
| Versión del documento | 1.7 — CI de pruebas activado con `[deploy]` |
| Estado | Borrador técnico, sujeto a aprobación |
| Base de código propuesta | [adndvlp/mrv](https://github.com/adndvlp/mrv), rama `main`, commit `e0e11dd` |
| Versión objetivo | `0.1.0-beta.1` como primera versión pública, `1.0.0` tras validación |
| Fecha | 2026-11-29 |
| Audiencia | Mantenedores, colaboradores y agentes de desarrollo |

## 1. Resumen ejecutivo

Pochtlan ComElect será la primera aplicación de Pochtlan, una futura suite de software empresarial. Su punto de partida es el código de MR.V, un proyecto de ecommerce para un cliente que quedó sin lanzamiento. ComElect será un producto genérico, instalable y extensible, con código fuente disponible y con tienda, administración y backend en una sola distribución. Podrá funcionar de manera autónoma, sin exigir instalar ninguna otra aplicación de Pochtlan.

El propietario elige dónde ejecutar la aplicación: equipo local, VPS, servidor propio, PaaS, nube privada o pública. No se requiere una cuenta de Pochtlan, servicio central, dominio del proveedor ni suscripción al proyecto para operar una instalación propia. Los servicios externos habilitados por el comerciante (por ejemplo, procesamiento de pagos) conservan sus propias condiciones, costos y requisitos.

**Propuesta de valor:** instala tu ecommerce donde quieras, controla tus datos y personaliza tu tienda sin depender de una plataforma propietaria de alojamiento.

**Posicionamiento:** *Self-hosted commerce. Deploy anywhere. Own your store.*

### 1.1 Decisiones de partida

- Reutilizar Next.js, TypeScript, React, Payload CMS y PostgreSQL. No reescribir el proyecto desde cero.
- Mantener un monolito modular desplegable como una aplicación; separar responsabilidades en código, no en procesos innecesarios.
- Una tienda y una organización por instalación en v1. Múltiples tiendas se podrán ejecutar como instalaciones independientes; no diseñar SaaS multi-tenant todavía.
- Entregar storefront funcional y panel de administración incluido, además de una API de integración.
- Ofrecer pagos con tarjeta mediante Stripe PaymentIntents en la beta. Mantener el modo catálogo sin Stripe ni SMTP. Posponer SPEI y otros métodos de liquidación diferida.
- Usar almacenamiento local persistente como opción de inicio y almacenamiento S3-compatible como opción de producción.
- Mantener español como idioma inicial, añadir inglés; una moneda base configurable por tienda.
- Validar las ventas primero con la legislación mexicana. Reutilizar las reglas comunes en otros países y añadir reglas específicas cuando la normativa exija un comportamiento distinto.
- No construir CRM, ERP, POS o contabilidad en esta etapa; preparar contratos para futuras aplicaciones de Pochtlan.

## 2. Contexto y diagnóstico del código existente

La revisión estática de `main` (`e0e11dd`) identifica catálogo, productos, categorías, usuarios, carrito, checkout, Stripe, pedidos, rastreo, contenidos y configuración de sitio. El repositorio ya tiene migraciones PostgreSQL, un adaptador R2 y configuración de Railway. La rama `csr` (`a2b003f`) añade Vitest y carga diferida de Stripe. F0 evaluará qué cambios de esa rama se pueden incorporar de forma puntual. No se ejecutaron la aplicación, las migraciones ni las pruebas durante esta revisión.

La rama `csr` contiene seis archivos de pruebas de Vitest sobre carrito, entorno, registro, envío, Stripe y permisos. En las ramas revisadas faltan las pruebas de navegador y regresión visual, la simulación completa de integraciones y un workflow de CI para ejecutar la suite en los commits marcados con `[deploy]`.

| Área | Situación observada | Cambio requerido |
|---|---|---|
| Identidad | Metadata y UI MR.V; referencias a jerseys, datos de jugadores e imágenes | Identidad genérica, contenido de demo original y configuración de marca |
| Productos | `sizes`, `team`, `isRestored`, personalizaciones específicas | Variantes, atributos y opciones configurables |
| Configuración | `SiteSettings` incluye contacto, redes, envío y SEO; MXN y valores fijos | Marca, moneda, idioma, país, políticas y reglas de envío configurables |
| Usuarios | Registro acepta `role` del cliente; campo `role` sin ACL de campo explícita | Rol de cliente impuesto por servidor; control de roles y privilegios |
| Pedidos | Creación pública en colección; ruta registra pago completado sin confirmar con Stripe | Creación mediante servicio de checkout, transición de pago verificada |
| Checkout | El cálculo recibe precios del cliente; cálculos de pedido y pago separados | Precios y cantidades validados desde catálogo; motor de totales único |
| Pagos | `main` inicializa Stripe al importar y `csr` usa `getStripe()` bajo demanda. Persisten la moneda `mxn` fija y el acoplamiento del catálogo | Adaptador opcional, moneda validada y catálogo independiente |
| Webhooks | Script apunta a `/api/webhooks/stripe`, pero no se observa esa ruta en el árbol revisado | Implementar y verificar webhook firmado e idempotente |
| Rastreo | El número de pedido y el correo permiten consultar la dirección de envío del invitado | Enlace de rastreo enviado por correo y respuesta limitada a estados y seguimiento |
| Accesos | `SiteSettings.update` acepta cualquier usuario autenticado | Limitar por rol y revisar REST, GraphQL y Local API |
| Storage | R2 forzado y almacenamiento local deshabilitado | Local/S3 mediante configuración; persistencia y control de exposición |
| Despliegue | El arranque de Railway ignora los errores de migración | Bloquear el arranque si falla la migración |
| Documentación | README genérico de Next.js; `.env*` ignorado; no se observó licencia ni Dockerfile | README real, plantilla de entorno sin secretos, licencia y distribución |

**Fuentes de diagnóstico (repositorio privado al redactar):** [package.json](https://github.com/adndvlp/mrv/blob/main/package.json), [payload.config.ts](https://github.com/adndvlp/mrv/blob/main/payload.config.ts), [Products.ts](https://github.com/adndvlp/mrv/blob/main/src/payload/collections/Products.ts), [Users.ts](https://github.com/adndvlp/mrv/blob/main/src/payload/collections/Users.ts), [Orders.ts](https://github.com/adndvlp/mrv/blob/main/src/payload/collections/Orders.ts), [SiteSettings.ts](https://github.com/adndvlp/mrv/blob/main/src/payload/globals/SiteSettings.ts), [registro](https://github.com/adndvlp/mrv/blob/main/app/(frontend)/api/users/create/route.ts), [intención de pago](https://github.com/adndvlp/mrv/blob/main/app/(frontend)/api/create-payment-intent/route.ts), [creación de pedido](https://github.com/adndvlp/mrv/blob/main/app/(frontend)/api/orders/create/route.ts), [R2](https://github.com/adndvlp/mrv/blob/main/src/payload/storage/r2Adapter.ts), [Railway](https://github.com/adndvlp/mrv/blob/main/railway.json).

## 3. Alcance y requisitos del producto

Prioridades: P0 = bloqueante de publicación; P1 = requisito de primera versión beta; P2 = mejora posterior. Una versión pública beta deberá completar P0 y P1 o documentar explícitamente las limitaciones que no comprometan seguridad, datos ni dinero.

| ID | Requisito funcional | Prioridad |
|---|---|---|
| FR-01 | Instalar la aplicación desde fuente o imagen Docker sin servicios obligatorios de Pochtlan | P0 |
| FR-02 | Crear el primer administrador desde el formulario existente de `/admin`, protegido con un código de instalación de un solo uso | P0 |
| FR-03 | Configurar nombre, logos, tema, país, moneda, idioma, contacto y SEO desde administración | P1 |
| FR-04 | Gestionar productos, categorías, imágenes, SKU, variantes, atributos, precio y stock | P1 |
| FR-05 | Mostrar catálogo, búsqueda básica, filtros, detalle y carrito responsive | P1 |
| FR-06 | Permitir compra invitada y autenticada con tarjeta cuando Stripe y el correo de la tienda estén configurados | P1 |
| FR-07 | Calcular precios, impuestos, descuentos si existen y envíos en el servidor, con México como primer país validado | P0 |
| FR-08 | Procesar Stripe con webhooks firmados, verificación de importe y moneda, idempotencia y conciliación de pagos y reservas | P0 |
| FR-09 | Gestionar pedidos y estados, mostrar historial privado y enviar a los invitados un enlace de rastreo por SMTP | P1 |
| FR-10 | Separar roles admin/editor/customer y aplicar permisos a nivel de API y campos | P0 |
| FR-11 | Admitir almacenamiento local persistente y S3-compatible | P1 |
| FR-12 | Operar modo catálogo sin credenciales de pagos; indicar checkout no disponible | P1 |
| FR-13 | Exportar catálogo y pedidos en formato documentado; respaldo y restauración completos | P1 |
| FR-14 | Proporcionar configuración de envío fijo/gratuito y aviso cuando no exista método válido | P1 |
| FR-15 | Configurar contenidos y políticas de privacidad, envío, devoluciones y términos | P1 |
| FR-16 | Registrar eventos de dominio versionados para integraciones futuras | P2 |
| FR-17 | SPEI y otros métodos de pago, adaptadores adicionales de envío y correo, y temas externos | P2 |

### 3.1 Fuera de alcance de la primera versión

Multiempresa/multitienda compartiendo base de datos, marketplace de vendedores, ERP, contabilidad fiscal, CFDI, CRM completo, POS, automatización avanzada de impuestos internacionales, marketplace de plugins, Kubernetes obligatorio, facturación por uso, checkout multimoneda por pedido y servicio cloud administrado por Pochtlan. La beta pública se distribuye como instalación limpia. La compatibilidad de hosting se rige por el contrato de la sección 10.

## 4. Arquitectura

```mermaid
flowchart TB
    U[Compradores] --> SF[Storefront Next.js]
    A[Administradores] --> PA[Payload Admin]
    X[Integraciones externas] --> API[API versionada]
    SF --> APP[Aplicación Pochtlan ComElect]
    PA --> APP
    API --> APP
    APP --> CORE[Dominio y servicios de comercio]
    CORE --> DB[(PostgreSQL)]
    CORE --> MEDIA[Adaptador de almacenamiento]
    CORE --> PAY[Adaptador de pagos]
    CORE --> EVT[Outbox / eventos futuros]
    MEDIA --> LOCAL[Volumen local]
    MEDIA --> S3[S3 / R2 / MinIO]
    PAY --> STRIPE[Stripe]
    STRIPE --> WH[Webhook firmado]
    WH --> CORE
```

Los límites del dominio separan catálogo, clientes, carrito, precios, pedidos, inventario, configuración y pagos. Next.js ofrece SSR, rutas y storefront; Payload aporta CRUD, administración, autenticación y persistencia; PostgreSQL es la fuente de verdad. Los endpoints validan entradas, verifican identidad y delegan al servicio del caso de uso. La lógica comercial no depende de componentes React ni de una implementación concreta de Stripe o R2.

### 4.1 Estructura objetivo del repositorio

```text
comelect/
├── app/
│   ├── (frontend)/              # storefront, cuenta, checkout
│   ├── (payload)/               # administrador, REST y GraphQL de Payload
│   └── ...                     # endpoints propios sin colisión de rutas
├── src/
│   ├── components/              # UI genérica y temas internos
│   ├── modules/
│   │   ├── catalog/
│   │   ├── inventory/
│   │   ├── pricing/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── customers/
│   │   └── settings/
│   ├── integrations/
│   │   ├── payments/            # contratos y adaptador Stripe
│   │   ├── storage/             # local y S3-compatible
│   │   └── events/              # contrato futuro
│   ├── payload/
│   │   ├── collections/
│   │   ├── globals/
│   │   ├── access/
│   │   └── hooks/
│   ├── config/                  # validación tipada del entorno
│   ├── i18n/
│   └── migrations/
├── tests/                       # unit, integration, e2e
├── scripts/                     # bootstrap, seed, tareas de mantenimiento
├── docs/                        # instalación, actualización, API, desarrollo
├── deploy/                      # ejemplos VPS/PaaS/reverse proxy
├── .github/workflows/
├── .env.example
├── Dockerfile
├── compose.yaml
├── payload.config.ts
├── package.json
├── README.md
├── LICENSE
├── CONTRIBUTING.md
└── SECURITY.md
```

La reorganización es incremental: mantener rutas de Next/Payload y migraciones vigentes hasta contar con pruebas. Evitar movimientos masivos solo por estética. No introducir monorepo ni paquetes publicados antes de que otra aplicación necesite reutilizarlos.

### 4.2 Reglas de dependencias

1. El dominio depende de contratos y tipos, no de SDK externos ni UI. El acceso a Payload puede encapsularse en servicios/adaptadores.
2. Los adaptadores traducen contratos internos a Stripe, S3 o almacenamiento local.
3. Las rutas públicas no exponen secretos ni aceptan campos de privilegio o totales como fuente de verdad.
4. Solo servicios de confianza realizan escrituras privilegiadas. Si usan `overrideAccess: true` de Payload Local API, deben aplicar autorización/validación antes de la operación; pasar `overrideAccess: false` y usuario cuando corresponda.
5. No crear dependencias entre módulos mediante importaciones circulares; centralizar transacciones críticas y contratos.

## 5. Diseño de datos

Las colecciones actuales se conservarán donde sea útil, con migraciones explícitas. Nombres siguientes representan el modelo objetivo y no obligan a crear tablas nuevas si Payload ya resuelve el requisito adecuadamente.

| Entidad | Campos / responsabilidades principales |
|---|---|
| `users` | Identidad, email único, nombre, roles, direcciones, identificadores de proveedor protegidos |
| `products` | Título, slug único, descripción, imágenes, estado, categorías, SEO |
| `categories` | Nombre, slug, relación padre opcional |
| `product-variants` | Producto, SKU único, combinación de opciones, precio en unidad menor, stock, estado |
| `product-options` | Nombre y valores configurables: talla, color, material u otros |
| `carts` | Usuario o sesión invitada, líneas con ID de variante y cantidad, expiración |
| `orders` | Número único, referencia pública opaca, cliente/invitado, direcciones snapshot, moneda, importes, estados e incidencias de pago o inventario |
| Acceso de rastreo invitado | Token opaco almacenado como hash, pedido, expiración y revocación |
| `order-items` | Variante/producto, SKU y nombre snapshot, cantidad, precio y personalización validada |
| `payments` | Pedido, proveedor, ID externo único, importe, moneda, estado, timestamps |
| `payment-events` | Proveedor + ID de evento único, resultado y fecha de procesamiento; datos mínimos |
| `inventory-reservations` | Variante, cantidad, pedido, expiración y estado (`active`, `consumed`, `released`) |
| `media` | Archivo, MIME validado, tamaño, backend y clave de almacenamiento |
| `site-settings` | Marca, región, moneda, idioma, envíos, impuestos simples, plazo de reserva de stock, SEO y contacto |
| `outbox-events` (P2) | ID, tipo, versión, aggregate ID, fecha, payload mínimo, intentos de entrega |

### 5.1 Integridad

- Importes monetarios en enteros de unidad menor ISO 4217; no asumir que todas las monedas tienen dos decimales. Validar rango seguro y compatibilidad del proveedor. Migrar precios históricos explícitamente desde MXN; no convertir moneda por cambiar un selector.
- Una moneda por pedido y tienda en v1. Cambiar moneda base exige una operación controlada de recotización del catálogo y preservación de pedidos históricos; no relabelar importes.
- Validar SKU único, combinación única de opciones por producto, cantidades enteras positivas y stock no negativo. Un producto simple tiene una variante por defecto.
- Guardar snapshots de precio, moneda, impuestos, nombre y direcciones del momento de compra. Los pedidos históricos no se recalculan cuando cambia el producto.
- Restricciones únicas para ID de pago y de evento por proveedor. La clave de idempotencia del checkout se vincula al comprador o sesión y a la solicitud validada. Repetir la misma solicitud recupera el mismo pedido. Reutilizar la clave con otros datos devuelve un conflicto.
- Evitar borrar pedidos pagados o productos referenciados físicamente; usar archivo o desactivación, con política de conservación y anonimización de datos personales.

### 5.2 Instalación limpia y actualización

La beta debe instalarse desde una base vacía. Las pruebas en PostgreSQL deben cubrir la instalación, la actualización entre revisiones de ComElect y la restauración de base y medios, todo con datos sintéticos.

Usar datos de prueba representativos del esquema heredado para comprobar la creación de la variante base, la conversión de precios en MXN a unidades menores y la conservación de moneda y totales de los pedidos. Si un producto tiene stock global y varias tallas, exigir una asignación explícita para convertir ese stock en inventario por talla. Conservar el estado de origen de los pedidos de prueba y verificar que un estado heredado `completed` por sí solo no acredita el pago.

Preferir migraciones aditivas y conservar las migraciones ya aplicadas. Para cambios irreversibles, documentar y probar la restauración compatible de base y medios.

## 6. Diseño funcional y API

### 6.1 Storefront y administración

El storefront incluye home genérica, catálogo, detalle, carrito, checkout, confirmación, cuenta y páginas de políticas. Los enlaces actuales en español podrán conservarse temporalmente mediante redirecciones; definir URLs canónicas sin romper navegación.

`SiteSettings` se amplía con branding (nombre, logo, favicon, tokens de color, tipografía de una lista segura), localización, moneda, país, metadatos, contacto, redes, reglas de envío e impuestos básicos. No exponer secretos en este global de lectura pública; separar configuración sensible en variables de entorno o registros de acceso restringido. En v1, un tema integrado configurable mediante tokens CSS, sin ejecución de JavaScript aportado por usuarios.

El administrador gestiona catálogo, stock, pedidos, usuarios autorizados y ajustes. Payload Admin sigue siendo la interfaz administrativa. Incorporar un checklist inicial: marca, catálogo, envío, pagos y publicación. No construir otro dashboard en v1.

### 6.2 API pública propuesta

Prefijo `/api/v1/commerce` para endpoints propios. Verificar que rutas explícitas no interfieran con el catch-all de Payload. Las APIs generadas por Payload no constituyen el contrato estable para futuras apps; deben quedar protegidas igualmente.

| Método / ruta relativa | Responsabilidad | Acceso |
|---|---|---|
| GET `/products` | Catálogo activo, paginación y filtros | Público |
| GET `/products/:slug` | Detalle público y variantes disponibles | Público |
| GET `/settings/public` | Configuración pública filtrada | Público |
| POST `/carts` | Crear carrito | Invitado/sesión |
| GET / PATCH `/carts/:id` | Leer o modificar carrito propio | Propietario/sesión |
| POST `/checkout/quote` | Cotizar carrito y envío | Propietario/sesión |
| POST `/checkout` | Crear pedido pendiente e iniciar pago | Propietario/sesión |
| GET `/orders/:id` | Consultar pedido propio. Para invitados, devolver solo el estado de la compra en curso | Cliente autorizado o sesión que creó el pedido |
| POST `/orders/track` | Consultar estado del pedido, del pago y del envío mediante token | Invitado con token vigente |
| POST `/orders/track/resend` | Solicitar un nuevo enlace al correo registrado, con respuesta genérica | Público con límite de frecuencia |
| POST `/webhooks/stripe` | Procesar evento firmado | Firma del proveedor |
| GET `/health/live` | Liveness sin secretos | Operación |
| GET `/health/ready` | Disponibilidad de DB y esquema necesario | Operación |

Los endpoints de registro/login existentes pueden evolucionar sin reimplementar la autenticación de Payload. Las entradas se validan con Zod. Los errores usan `code`, `message` y `requestId`. La paginación tiene un máximo y las respuestas excluyen campos sensibles. OpenAPI documenta el contrato que consumen la UI y las pruebas. Las rutas antiguas de checkout y rastreo se retiran, se deshabilitan o delegan al mismo servicio con las mismas comprobaciones.

La URL canónica para Stripe es `/api/v1/commerce/webhooks/stripe`. El script local `stripe:webhooks` y la guía de despliegue deben usar esa URL.

Después de confirmar el pago, la aplicación envía por SMTP un enlace de rastreo con token aleatorio de alta entropía, con expiración y revocación. El número de pedido y el correo solo sirven para solicitar un enlace al correo ya registrado. La vista pública muestra el estado del pedido, del pago y del envío y, cuando exista, el seguimiento del transportista. Un fallo temporal de correo se registra para reintento y el pedido conserva su estado de pago.

### 6.3 Autorización

| Capacidad | Admin | Editor | Customer | Invitado |
|---|---|---|---|---|
| Ajustes globales y roles | Sí | No | No | No |
| Gestionar catálogo y contenido | Sí | Sí | No | No |
| Administrar pedidos/fulfillment | Sí | Sí, campos permitidos | No | No |
| Cambiar estado de pago verificado | Solo servicio de pagos; admin inicia acciones auditadas | No directo | No | No |
| Leer catálogo activo | Sí | Sí | Sí | Sí |
| Leer carrito/pedido propio | Según operación | Según operación | Sí | Con sesión/token |
| Editar perfil propio sin privilegios | Sí | Sí | Sí | No |

Aplicar mínimo privilegio a REST, GraphQL, Local API, campos, cargas de archivos, APIs propias y endpoints de bootstrap. La UI no es una barrera de seguridad. Los identificadores de proveedor, totales, roles y estados de pago quedan protegidos contra escrituras directas del cliente.

## 7. Checkout, inventario y pagos

### 7.1 Secuencia de compra

```mermaid
sequenceDiagram
    participant C as Comprador
    participant A as Pochtlan
    participant D as PostgreSQL
    participant S as Stripe
    C->>A: Solicitar checkout con carrito y clave idempotente
    A->>D: Validar catálogo, precios, cantidades y stock
    A->>D: Transacción: pedido pendiente, intento y reserva
    A->>S: Crear intención por importe y moneda del pedido
    S-->>A: Referencia e información de pago
    A-->>C: Datos necesarios para confirmar pago
    C->>S: Confirmar mediante interfaz Stripe
    S->>A: Webhook firmado
    A->>D: Validar referencia, importe, moneda y unicidad
    A->>D: Transacción: pago confirmado y stock actualizado
    A-->>S: Confirmar recepción
    C->>A: Consultar estado real del pedido
    A-->>C: Pendiente / pagado / fallo según DB
```

1. El cliente transmite identificadores de variante, cantidades y opciones; nunca se confía en precios, descuentos, envío, impuesto, stock o estado de pago aportados por el cliente.
2. El servidor comprueba disponibilidad y calcula una cotización inmutable con vencimiento. Si cambia precio o stock, obliga a recotizar y confirmar.
3. Crear pedido pendiente, intento de pago y reserva en la misma transacción PostgreSQL, con verificación atómica de disponibilidad por variante. La reserva tiene un plazo de 60 minutos desde su creación, configurable por tienda desde el panel. El stock disponible es el stock físico menos las reservas activas. Las llamadas a Stripe ocurren fuera de la transacción y usan una clave de idempotencia estable por intento.
4. Stripe procesa tarjetas con sus componentes. La aplicación no recibe ni almacena números de tarjeta ni CVV. La confirmación de la UI nunca es evidencia suficiente de pago.
5. Verificar la firma sobre el cuerpo original del webhook, el ambiente y la cuenta esperados, la referencia, el importe y la moneda. Aplicar transiciones válidas y deduplicar el evento en la misma transacción que actualiza el pago y la reserva. Responder éxito tras confirmar la transacción. Reintentar los errores recuperables.
6. Al confirmar el pago, consumir la reserva y descontar el stock físico una sola vez. El vencimiento bloquea nuevos intentos para ese pedido e inicia la conciliación y, si procede, la cancelación de la intención. Liberar la reserva solo cuando Stripe confirme la cancelación o se compruebe que la creación quedó descartada, incluida cualquier llamada en curso. Si al consultar a Stripe por el vencimiento el resultado sigue incierto o el cobro continúa procesándose, mantener la reserva y mostrar «Pago por verificar» en el panel de pedidos hasta confirmar el resultado. Si se verifica un cobro que no puede surtirse, registrar el pago y abrir una incidencia para reembolso o revisión sin marcar el pedido como surtido.
7. La página de éxito consulta el estado persistido y contempla pagos pendientes. Al confirmar la compra, retirar del carrito solo las líneas compradas que correspondan a la versión de carrito procesada. Enviar el enlace de rastreo al invitado después de confirmar el pago.

La instalación incluye una tarea periódica que retoma intentos pendientes, reservas vencidas y notificaciones sin enviar después de un reinicio. Si Stripe pudo crear una intención pero la respuesta se perdió, intentar recuperar el resultado con la misma clave durante su ventana de idempotencia. Si esa ventana termina con el resultado aún incierto, conciliar con Stripe o escalar a revisión antes de crear otro intento. Webhook y conciliación usan las mismas transiciones y protegen los cambios concurrentes de pago y stock.

### 7.2 Estados y consistencia

Separar estado de pago (`pending`, `processing`, `paid`, `failed`, `canceled`, `partially_refunded`, `refunded`) de fulfillment (`unfulfilled`, `processing`, `shipped`, `delivered`, `canceled`). Mapear estados legacy y definir transiciones permitidas. Un pedido pagado no vuelve a pendiente por un evento atrasado. Un fallo de un intento no invalida un pago posterior legítimo. Reembolsos registran importes y eventos; reposición de stock requiere decisión de fulfillment, no ocurre automáticamente por todo reembolso.

Cada pedido admite como máximo una intención que aún pueda cobrar o cuyo resultado sea incierto. La conciliación determina el estado de esa intención antes de habilitar un intento de reemplazo. Los ajustes de inventario deben respetar las reservas activas.

### 7.3 Contratos de integración

```ts
type Money = { amountMinor: number; currency: string };
interface PaymentProvider {
  createPayment(input: {
    orderId: string; amount: Money; idempotencyKey: string;
  }): Promise<{ providerPaymentId: string; clientData: Record<string, unknown> }>;
  verifyEvent(rawBody: Uint8Array, headers: Headers): Promise<PaymentEvent>;
  getPayment(providerPaymentId: string): Promise<PaymentSnapshot>;
  cancelPayment(input: { providerPaymentId: string; idempotencyKey: string }): Promise<PaymentSnapshot>;
  refund(input: { providerPaymentId: string; amount: Money; idempotencyKey: string }): Promise<RefundResult>;
}
```

`PaymentEvent`, `PaymentSnapshot` y `RefundResult` son tipos internos por implementar; los adaptadores deben normalizar estados y errores. El fragmento es un contrato conceptual, no código listo para compilar. El adaptador Stripe se inicializa solo al habilitarlo. Evitar sincronización obligatoria de productos con Stripe: para PaymentIntents, el catálogo local es autoridad; si se conserva el sync, hacerlo opcional, idempotente, con manejo de moneda y protección contra recursión.

### 7.4 Precios, impuestos y envío por país

México es el primer país que se valida para ventas. Mostrar los precios finales de los productos y, cuando se conozca el destino, el costo del envío. Antes de confirmar el pago, mostrar el total con impuestos y cargos aplicables conforme al [artículo 7 Bis de la Ley Federal de Protección al Consumidor](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPC.pdf#page=3). Validar el tratamiento de cada cargo de envío y su relación con la base gravable de la venta para los casos soportados en México. La [Ley del Impuesto al Valor Agregado](https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf) es la referencia para los casos de IVA.

Para la beta en México, tomar los importes de catálogo y envío como precios finales. Aplicar la regla fiscal validada para desglosar, cuando corresponda, qué parte de cada importe es impuesto. Conservar precisión durante el cálculo y redondear una vez por línea y por envío a la unidad menor de la moneda cuando la regla aplicable lo permita. Guardar el desglose y las tasas aplicadas en el pedido. El total de la cotización confirmada, el pedido y el cobro deben coincidir.

El cálculo y la presentación del total deben reutilizarse al incorporar otros países. Añadir una regla específica y sus pruebas cuando un requisito local requiera un comportamiento diferente. Validar las reglas de cada país antes de habilitar ventas en ese mercado.

## 8. Seguridad, privacidad y publicación

### 8.1 Bloqueantes P0 de seguridad

| ID | Corrección | Verificación obligatoria |
|---|---|---|
| SEC-01 | Registro público fija `customer`; ACL de campo `role` y atributos privilegiados; bootstrap seguro | Invitados y clientes no pueden crear ni elevar rol por ninguna API |
| SEC-02 | Precios y totales calculados desde datos persistidos | Alterar precios o cantidades inválidas del request no cambia el cobro legítimo |
| SEC-03 | Pago verificado, webhook firmado, importes/moneda y transiciones validadas | Evento falso, duplicado o de otro pedido no confirma ni duplica compra |
| SEC-04 | Cerrar creación pública directa de `Orders` y escritura de estados/identificadores protegidos | No se crean pedidos pagados desde REST/GraphQL ni rutas legacy |
| SEC-05 | Ajustes solo admin, catálogo público limitado a productos activos, consultas de clientes restringidas y Local API con autorización explícita | Pruebas negativas por rol, propiedad del recurso y endpoint, incluidos los generados por Payload |
| SEC-06 | Validar tipos, límites, uploads, MIME real, origen y sesiones; proteger endpoints con rate limiting | Requests malformados y acceso cruzado se rechazan |
| SEC-07 | Secretos obligatorios en producción, no logs de PII/tokens, no claves en cliente | Escaneo de repositorio/build y redacción verificada |
| SEC-08 | Revisar historial Git completo, ramas, tags, LFS, releases, docs y artefactos por secretos, datos y derechos | Reporte revisado; rotación/revocación si hubo exposición; release limpio |
| SEC-09 | Dependencias auditadas, CI y reporte privado de vulnerabilidades | Sin hallazgos críticos/altos explotables pendientes; excepciones justificadas para otros hallazgos |

Usar cookies seguras en producción, `HttpOnly` cuando aplique, `SameSite` y protección CSRF para mutaciones basadas en cookies. Configurar TLS, CSP compatible con Stripe y encabezados defensivos. Limitar orígenes y URLs remotas y revisar `dangerouslyAllowSVG` y el tratamiento de SVG para prevenir SSRF y XSS. Los límites de frecuencia deben ser compartidos cuando se habiliten varias réplicas. Excluir los tokens de rastreo de logs y referencias a terceros.

Corregir los fallos heredados de registro, cobro y confirmación de pedidos en F1 de ComElect. Verificar las correcciones con las APIs reales en un entorno aislado, datos sintéticos y Stripe sandbox.

### 8.2 Protección del repositorio original

Antes de publicar, confirmar los derechos de distribución del código y de los recursos preparados para MR.V. Retirar logos, fotografías, tipografías no redistribuibles, datos de jugadores que no correspondan, dominios, contactos, ejemplos reales, IDs externos, documentación sensible y datos de terceros. Revisar también los permisos contractuales y las licencias transitivas.

**Estrategia recomendada:** conservar `adndvlp/mrv` privado; trabajar en una rama privada de refactorización y crear un repositorio público nuevo `pochtlan/comelect` desde una instantánea auditada y autorizada, conservando atribuciones legales necesarias. Si no se dispone de la organización, utilizar un nombre temporal autorizado. No hacer público el repositorio original automáticamente. Un repositorio nuevo evita publicar su historial por accidente, pero no reemplaza revisar la instantánea, los derechos ni rotar credenciales comprometidas.

La licencia de ComElect permitirá a cada comerciante instalar, adaptar y operar su propia tienda para vender al público, incluida la opción de contratar infraestructura de alojamiento para su instalación. Ofrecer ComElect o una versión derivada a otros comerciantes como plataforma de ecommerce alojada o gestionada a cambio de pago requerirá autorización expresa del titular.

La opción recomendada es una licencia propia de código fuente disponible. La [Elastic License 2.0](https://www.elastic.co/licensing/elastic-license) sirve como referencia para la restricción de servicios gestionados. El texto de ComElect debe delimitar el servicio comercial sujeto a autorización y permitir expresamente que el público use el catálogo, el carrito y el checkout de una tienda propia. El titular debe aprobar el texto definitivo después de confirmar los derechos de distribución y revisar las licencias de terceros.

Incluir `SECURITY.md`, `CONTRIBUTING.md`, código de conducta y avisos de terceros. Antes de publicar, comprobar la disponibilidad del repositorio y de la imagen de contenedor previstos y, si se va a usar, del dominio.

## 9. Configuración, proveedores y portabilidad

La configuración de infraestructura se inyecta por variables de entorno validadas al inicio. La configuración comercial no secreta reside en PostgreSQL y se modifica desde el panel. No hardcodear hostnames, proveedor, región, credenciales, moneda o identidad.

| Variable propuesta | Uso | Requisito |
|---|---|---|
| `NODE_ENV`, `PORT`, `HOSTNAME` | Proceso HTTP | Valores de entorno; puerto por defecto 3000 |
| `DATABASE_URI` | Conexión PostgreSQL | Obligatoria |
| `PAYLOAD_SECRET` | Secreto de Payload | Obligatorio, aleatorio y de alta entropía |
| `APP_URL` | URL pública canónica | Obligatoria en producción; localhost en desarrollo |
| `STORAGE_DRIVER` | `local` o `s3` | Default local |
| `MEDIA_PATH` | Directorio persistente | Requerida para local; default documentado |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` | Almacenamiento compatible | Condicional según driver/proveedor |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Credenciales S3 | Condicional; admitir credenciales de entorno/roles cuando proceda |
| `S3_FORCE_PATH_STYLE`, `MEDIA_PUBLIC_URL` | Compatibilidad y URL pública | Según proveedor |
| `PAYMENT_PROVIDER` | `none` o `stripe` | Default none |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Credenciales y verificación | Obligatorias cuando Stripe está habilitado |
| `STRIPE_PUBLISHABLE_KEY` | Clave pública, expuesta mediante configuración segura | Obligatoria con Stripe |
| `SMTP_URL`, `MAIL_FROM` | Conexión SMTP con TLS y remitente de enlaces de rastreo | Obligatorias para la compra invitada. El modo catálogo funciona sin correo |
| `LOG_LEVEL` | Nivel de registro | Opcional |

Documentar la transición desde `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MEDIA_HOSTNAME`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` y las variables R2 actuales. Versionar `.env.example` con valores ficticios y mantener fuera de Git los archivos con credenciales. Validar la configuración al arrancar y entregar al navegador solo los valores públicos necesarios. Resolver `APP_URL`, los medios y la clave pública de Stripe durante la ejecución. Usar rutas de medios del mismo origen con ambos drivers en la instalación de referencia. Si se admite una URL externa, validarla durante la ejecución. La compilación debe poder completarse sin conexión al entorno de producción ni credenciales reales.

## 10. Instalación y despliegue

### 10.1 Contrato de ejecución

La referencia para la beta es Node.js 24 LTS con PostgreSQL, un proceso HTTP persistente y almacenamiento durable (local o S3). F0 debe verificar el lockfile, el build y las migraciones, y fijar las versiones exactas de Node.js y PostgreSQL para CI, Docker y la guía. La app escucha en `0.0.0.0:$PORT` y admite un proxy HTTPS. En PaaS sin disco persistente se usa almacenamiento S3-compatible.

### 10.2 Distribución Docker de referencia

- Dockerfile multi-stage reproducible, instalación con lockfile (`npm ci`), usuario no root, imagen mínima soportada, manejo de señales y healthcheck. Validar Next standalone y dependencias nativas como `sharp`; si standalone no es compatible, usar runtime Node completo documentado.
- `compose.yaml`: servicio `app`, `db` PostgreSQL, tarea one-shot `migrate`; volumen DB y volumen medios. No publicar el puerto DB por defecto. La app arranca solo si DB está lista y migración exitosa; bootstrap de admin seguro, sin credenciales fijas.
- Publicar imágenes versionadas en GHCR tras aprobación: `ghcr.io/pochtlan/comelect:0.1.0-beta.1` (nombre objetivo, no existente/verificado). Tags semver, digest para reproducibilidad, arquitectura amd64 inicial; arm64 solo tras probar.
- Reverse proxy/TLS fuera del contenedor o ejemplo de despliegue incluido. Backups de DB y medios en destino separado.

Flujo objetivo desde código fuente:

```bash
git clone https://github.com/pochtlan/comelect.git
cd comelect
cp .env.example .env
# Configurar secretos, URL y proveedor opcional según la guía.
docker compose up -d --build
```

Flujo objetivo sin contenedores:

```bash
npm ci
npm run migrate
npm run dev
# Producción: npm run build && npm start, con migraciones previas al arranque.
```

Acceso inicial `http://localhost:3000`; administrador `/admin`. Los comandos y URLs de repositorio/imagen son el objetivo de implementación, no instrucciones verificadas para el repositorio actual. La guía deberá cubrir creación de DB, secretos y bootstrap antes de ejecutarlos.

### 10.3 Matriz de despliegue

| Entorno | Aplicación | DB / medios | Verificación |
|---|---|---|---|
| Local Windows/macOS/Linux | Docker Desktop/Engine compatible o Node | Contenedor PostgreSQL + volumen local | Instalación limpia y reinicio |
| VPS Linux / on-premise | Compose o imagen + reverse proxy | PostgreSQL local/remoto + volumen/S3 | TLS, backups, upgrade |
| PaaS (Railway como referencia) | Dockerfile/imagen o build Node | PostgreSQL gestionado + S3 o disco persistente | Puerto dinámico, migraciones, webhook |
| Nube IaaS (AWS/GCP/Azure u otros) | VM o servicio de contenedores compatible | PostgreSQL compatible + storage durable | Guía portable sin SDK obligatorio de nube |
| Réplicas múltiples | Contenedores detrás de balanceador | DB y S3 compartidos | Idempotencia, rate limit compartido, un migrador y jobs coordinados; P2 hasta probar |

No introducir Kubernetes como requisito. Ofrecer ejemplos adicionales cuando estén probados. La ruta actual Railway `npm run migrate || true && npm start` debe cambiar por un flujo que bloquee el arranque ante una migración fallida. En CI/CD ejecutar una única tarea de migración con control de concurrencia; no correr migraciones en cada réplica.

### 10.4 Instalación inicial y operación

Reutilizar el formulario de Payload en `/admin` que documenta la instalación de MR.V para crear el primer administrador. El servidor valida un código de instalación aleatorio de un solo uso y con expiración, asigna el rol `admin` y cierra el alta inicial al crear la cuenta. La creación y el consumo del código se realizan de forma atómica para impedir altas simultáneas. El registro público se habilita después del alta inicial y asigna siempre el rol `customer`.

El administrador configura marca, país, moneda e idioma desde el panel. La tienda sin Stripe opera en modo catálogo. El estado de salud excluye credenciales y detalles de infraestructura.

## 11. Integración futura con la suite Pochtlan

Pochtlan ComElect es una aplicación autónoma, pero deberá poder integrarse con aplicaciones futuras (Inventory, CRM, Sales, POS, Accounting). No compartir directamente tablas entre apps ni hacer que esta tienda dependa de un supuesto `pochtlan-core` aún inexistente.

| Contrato futuro | Propósito |
|---|---|
| API HTTP versionada | Operaciones explícitas de catálogo, clientes y pedidos |
| Identidad | Posibilidad de OIDC/SSO en el futuro; Payload auth autónomo de inicio |
| Identificadores externos | UUID público estable o mapeo de ID legacy + ID externo; no depender de claves locales de otra app |
| Eventos | `commerce.order.created.v1`, `commerce.order.paid.v1`, `commerce.order.fulfilled.v1`, `commerce.product.updated.v1`, `commerce.stock.changed.v1` |
| Webhooks salientes | Firma, reintentos, deduplicación, versionado, entrega al menos una vez (P2) |
| Exportación | CSV/JSON documentados y respaldos portables |
| SDK/UI compartidos | Extraer paquetes cuando exista una segunda aplicación consumidora |

Los eventos se generan tras cambios confirmados mediante outbox transaccional cuando se implemente P2. Consumidores idempotentes, compatibilidad de versiones y payloads sin PII innecesaria. En v1 ComElect es autoridad de catálogo, stock y pedidos; al integrar Inventory definir por escrito quién es autoridad y cómo se resuelven conflictos, sin escrituras dobles no coordinadas.

## 12. Requisitos no funcionales y operación

| ID | Objetivo | Medición / aceptación |
|---|---|---|
| NFR-01 | Portabilidad | Mismo digest de imagen en local, VPS y un PaaS de referencia. Verificar dos configuraciones en ejecución con drivers de medios y modos de pago distintos |
| NFR-02 | Integridad | Pedidos, cobros y descuentos de stock únicos, stock no negativo y totales consistentes bajo reintentos y concurrencia |
| NFR-03 | Rendimiento | Objetivo inicial p95 API catálogo <= 500 ms y checkout interno <= 1 s sin latencia del proveedor; benchmark documentado (2 vCPU/4 GB, 1.000 productos, 20 usuarios concurrentes), ajustar tras medición |
| NFR-04 | Recuperación | Procedimiento de backup y restore probado; objetivo inicial RPO 24 h, RTO 2 h en entorno de referencia, no garantía SaaS |
| NFR-05 | Accesibilidad | Flujos esenciales con teclado, foco visible, etiquetas y contraste; objetivo WCAG 2.2 AA, sin declarar conformidad hasta auditoría |
| NFR-06 | Observabilidad | Logs estructurados con request ID, estado de checkout y webhook sin PII; healthchecks y guía de alertas |
| NFR-07 | Mantenibilidad | TypeScript estricto, lint, pruebas de reglas críticas, documentación de configuración y migración |
| NFR-08 | Privacidad | Sin telemetría obligatoria, políticas configurables, exportación/retención de datos y secretos externos |
| NFR-09 | Cobertura y CI | Matriz de pruebas de toda la interfaz y el backend, simulación de integraciones y resultados de la suite completa para cada commit marcado con `[deploy]`, según la sección 13 |

Backups: `pg_dump`/restore compatible para DB, copia de medios con verificación de consistencia y secreto de Payload almacenado por separado; proteger con cifrado y permisos. Restaurar periódicamente en entorno aislado. Actualizaciones: release notes, respaldo, ventana de mantenimiento si procede, tarea de migración, verificación de salud y rollback documentado. La gestión fiscal y protección de datos específica de cada jurisdicción corresponde a la operación local; ofrecer funciones y documentación, no prometer cumplimiento legal universal.

## 13. Pruebas y CI/CD

### 13.1 Cobertura de interfaz y backend

Mantener una matriz que vincule cada página, flujo visible, endpoint y módulo del backend con sus pruebas. Registrar los roles y estados aplicables en cada caso. Cada página y regla nueva se incorpora a la matriz con sus pruebas en el mismo cambio.

- **Interfaz y flujos completos.** Usar Playwright o una herramienta equivalente para recorrer todas las vistas de la tienda y los flujos del panel administrativo. Cubrir alta inicial, configuración, catálogo, búsqueda, detalle, variantes, carrito, registro, sesión, cuenta, pedidos, checkout invitado y autenticado, confirmación, rastreo, políticas, administración y modo catálogo. Verificar navegación, formularios, permisos y estados de carga, vacío, error y éxito donde existan. Probar en escritorio y móvil, con español e inglés y en los navegadores soportados.
- **Regresión visual.** Comparar capturas de referencia de todas las vistas y sus estados relevantes en escritorio y móvil. Versionar las capturas con datos, fuentes, navegador y entorno de renderizado reproducibles. Publicar las diferencias cuando una comparación falle y revisar los cambios deliberados de referencia en la PR. Se puede seguir la [guía de comparaciones visuales de Playwright](https://playwright.dev/docs/test-snapshots).
- **Backend.** Probar cada módulo y endpoint con casos normales, límites y errores. Incluir configuración, usuarios, permisos por rol, catálogo, variantes, carrito, precios, impuestos, envío de costo cero, inventario, pedidos, pagos, correo, medios, exportación e instalación. Generar informes de cobertura de sentencias y ramas por módulo. Usar la matriz y el informe para verificar que también se cubren validaciones, estados alternativos y fallos.
- **Integración.** Ejecutar el servidor y sus rutas reales contra PostgreSQL de prueba. Cubrir instalación desde cero, actualización, persistencia, rollback, reservas concurrentes, recuperación tras reinicio y aplicación única de cobros y descuentos de stock. Verificar los efectos en la base de datos y en el estado que ve el comprador.
- **Seguridad.** Probar permisos en las rutas de ComElect y en REST, GraphQL y Local API de Payload. Verificar protecciones contra escalación de rol, acceso cruzado, totales manipulados, tokens vencidos, entradas malformadas y archivos inválidos. Escanear secretos, dependencias e imagen.

### 13.2 Simulación de integraciones

La suite automática usa datos sintéticos y respuestas reproducibles. Simular las dependencias externas en el límite del adaptador, o mediante un servicio local equivalente, y ejecutar la lógica real de ComElect. Los simuladores pertenecen al entorno de prueba. Los casos de contrato verifican que las respuestas y los errores simulados coincidan con las interfaces de los proveedores utilizadas por los adaptadores.

- **Stripe.** Simular creación, consulta y cancelación de intentos y reembolsos. Cubrir cobro aprobado, rechazado, pendiente o que requiere una acción del comprador, respuesta perdida, desconexión y reintentos. Enviar eventos de prueba al webhook real de ComElect y verificar la firma con un secreto de prueba. Cubrir eventos inválidos, repetidos o fuera de orden, importes o monedas distintos y confirmación durante el vencimiento de la reserva. Comprobar que el pedido, el cobro y el stock se actualicen una sola vez cuando corresponda. [Documentación de webhooks de Stripe](https://docs.stripe.com/webhooks).
- **Correo y medios.** Capturar mensajes en un buzón SMTP local y comprobar el contenido, entrega y reenvío del enlace de rastreo. Probar el almacenamiento local y un servicio S3-compatible de prueba con cargas, lectura, permisos y fallos de conexión. Simular interrupciones y verificar recuperación sin pérdida de pedidos ni archivos.

Antes de publicar, ejecutar también una compra invitada y una autenticada con Stripe en sandbox y verificar la recepción de su webhook. Esta comprobación valida el adaptador contra Stripe además de los casos reproducibles en CI.

### 13.3 CI de pruebas con `[deploy]`

Configurar GitHub Actions desde F0 para ejecutar las pruebas solo cuando el asunto del commit, es decir, la primera línea del mensaje, contenga el marcador literal `[deploy]`. En cada `push` o actualización de PR, revisar los commits nuevos y ejecutar las comprobaciones para cada SHA marcado. Si un envío agrupa varios commits, evaluar el asunto de cada uno. Cuando el último commit de una PR esté marcado, la integración requiere que pasen las comprobaciones de esa revisión. [Eventos de GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#push).

La suite que activa `[deploy]` incluye `npm ci`, typecheck, lint, build y pruebas unitarias, de integración, E2E y visuales. Mantener scripts `typecheck`, `test`, `test:integration`, `test:e2e`, `test:visual` y `test:ci`, con dependencias fijadas por lockfile. Guardar resultados por SHA, informes de cobertura, trazas de fallos del navegador y diferencias visuales. Las pruebas usan servicios aislados y credenciales de prueba, con las llamadas a proveedores reales fuera de la suite de CI.

En las verificaciones de distribución, usar el mismo digest con almacenamiento local y modo catálogo, y con S3-compatible, Stripe sandbox y SMTP de prueba. Comprobar persistencia tras reinicio, bloqueo del arranque ante una migración fallida, restauración y despliegue en VPS y PaaS. Publicar imágenes y artefactos mediante el workflow de release para tags autorizados con los permisos mínimos. Ese workflow verifica que la suite haya pasado para el SHA exacto del tag. Incluir SBOM, checksums y procedencia cuando se configure ese workflow.

## 14. Plan de implementación por fases

El agente o equipo debe ejecutar fases en orden, con PRs pequeños, pruebas y documentación. No iniciar cambios destructivos ni publicación automática.

| Fase | Entregables | Criterio de salida |
|---|---|---|
| F0 — Baseline | Rama privada `refactor/pochtlan` desde la revisión de `main` indicada, evaluación de cambios puntuales de `csr`, inventario del código y los recursos, revisión de derechos y CI para las comprobaciones disponibles con `[deploy]` | Build, pruebas disponibles y versiones de Node.js y PostgreSQL registrados. El CI informa resultados por SHA marcado |
| F1 — Seguridad y checkout | SEC-01 a SEC-07, variante base por producto, precios en unidades menores, moneda por pedido, stock transaccional, migraciones aditivas, checkout de tarjeta, webhook y tarea periódica de conciliación | Pruebas negativas sobre APIs reales y cobro sandbox consistente con el pedido y el stock bajo reintentos y vencimiento |
| F2 — Generalización | Marca genérica, settings, gestión de variantes y moneda base, i18n, seed original, historial y rastreo invitado por SMTP | Catálogo genérico, totales históricos sintéticos conservados y enlace de invitado probado |
| F3 — Infraestructura | Config en ejecución, storage local/S3, modo catálogo sin Stripe ni SMTP, Dockerfile, Compose, migrador, ejecución de las tareas periódicas y health | Instalación limpia, persistencia y reanudación de tareas verificadas. La migración fallida bloquea el arranque |
| F4 — Calidad y docs | Matriz completa de interfaz y backend, pruebas E2E y visuales, simulación de integraciones, suite completa en CI, OpenAPI y documentación de instalación, respaldos y actualizaciones | Cobertura de la matriz comprobada, resultados para commits marcados con `[deploy]`, matriz de despliegue y restauración verificadas |
| F5 — Publicación | Auditoría final SEC-08/09, licencia autorizada, repo limpio, README, tag beta e imagen | Aprobación del titular, sin secretos ni datos del cliente, checklist completo |
| F6 — Ecosistema | Eventos/outbox, webhooks externos, contratos SDK, siguientes adaptadores | Integración probada con consumidor real; no bloquea beta |

### 14.1 Mapa de cambios iniciales

| Archivo o área actual | Acción |
|---|---|
| `app/(frontend)/api/users/create/route.ts`, `src/payload/collections/Users.ts`, `src/payload/access/index.ts` | P0: rol impuesto por servidor, acceso de campos, pruebas de autorización |
| `app/(frontend)/api/create-payment-intent/route.ts`, `app/(frontend)/api/orders/create/route.ts`, `src/payload/collections/Orders.ts` | P0: reemplazar lógica por servicio seguro y estados verificados |
| `app/(frontend)/api/track-order/route.ts` | Retirar el rastreo antiguo o delegarlo a la comprobación de token y a la respuesta pública limitada |
| `src/payload/globals/SiteSettings.ts`, `app/(frontend)/api/site-settings/route.ts` | ACL, configuración pública filtrada, settings genéricos |
| `src/payload/collections/Products.ts`, `Cart.ts`, componentes de producto y checkout | Variantes/stock y opciones genéricas; migraciones y UI |
| `src/lib/stripe.ts`, `src/payload/hooks/syncStripeProduct.ts`, `scripts/sync-stripe-products.ts`, `package.json` | Adaptador opcional, catálogo desacoplado, moneda del pedido y script local apuntando al webhook canónico |
| `payload.config.ts`, `src/payload/storage/r2Adapter.ts`, `next.config.ts` | Drivers, env runtime, seguridad de imágenes y origen |
| `app/(frontend)/layout.tsx`, páginas y `src/components`, `src/data/players.json`, `public/` | Identidad configurable, retirar recursos específicos o no autorizados |
| `railway.json`, `nixpacks.json`, `.gitignore`, `package.json` | Migración fail-fast, instalación portable, scripts y nombre del proyecto |
| `README.md`, documentos MRV, nuevos archivos de release | Guías genéricas, auditoría, licencia y contribución |

## 15. Criterios de aceptación de la beta pública

- [ ] Una instalación desde una base vacía ejecuta todas las migraciones y permite crear el primer administrador desde `/admin` con el código de instalación. El código queda invalidado y las cuentas del registro público se crean como clientes.
- [ ] El mismo digest se prueba en local, VPS y el PaaS de referencia. Los pasos documentados cubren dos configuraciones en ejecución sin recompilar.
- [ ] El modo catálogo arranca y permite gestionar productos sin Stripe, SMTP, R2, cuenta Pochtlan ni un proveedor de nube específico.
- [ ] Reiniciar contenedores no elimina productos, usuarios, pedidos ni medios.
- [ ] Un comerciante configura marca y crea productos ajenos a MR.V con variantes sin editar código.
- [ ] Compradores autenticados e invitados completan compras con tarjeta en sandbox. Un pago confirmado actualiza el pedido y el stock una sola vez. El vencimiento concurrente y los reintentos conservan la consistencia con el plazo por defecto y con un plazo personalizado.
- [ ] Las pruebas de México en MXN verifican el precio final, el envío fijo o gratuito, el desglose de impuestos cuando corresponda y la coincidencia entre el total mostrado, el pedido y el cobro.
- [ ] Si el pago sigue sin confirmarse al vencer la reserva y consultar a Stripe, el panel muestra «Pago por verificar» y el producto sigue apartado hasta confirmar el resultado.
- [ ] Un invitado recibe su enlace de rastreo y puede pedir otro. Los tokens inválidos o vencidos se rechazan. El rastreo público muestra estado y seguimiento, con la dirección de envío excluida.
- [ ] Precios manipulados, roles no autorizados, accesos cruzados y eventos falsos/duplicados no producen efectos indebidos.
- [ ] La instalación limpia, la actualización y la restauración de base y medios pasan con datos sintéticos. La moneda y los totales de pedidos históricos de prueba se conservan.
- [ ] La matriz de pruebas cubre toda la interfaz y los módulos y endpoints del backend. Las capturas visuales de escritorio y móvil pasan y los escenarios simulados de Stripe, correo y almacenamiento verifican éxitos y fallos.
- [ ] CI ejecuta la suite completa solo para los commits cuyo asunto contiene `[deploy]`, incluidos los commits marcados que se agrupen en un mismo push. Si el último commit de una PR está marcado, sus comprobaciones deben pasar para que se pueda integrar.
- [ ] Migraciones fallidas bloquean release/arranque; CI pasa sin omitir errores.
- [ ] Repo público no contiene secretos, PII, marca/recursos del cliente sin permiso ni artefactos sensibles. Los derechos de distribución y el texto de licencia están aprobados y la licencia refleja los permisos para tiendas propias y la restricción de SaaS comercial.
- [ ] README, API, configuración, instalación, actualización, seguridad, contribución y limitaciones publicadas.
- [ ] Responsable del proyecto autoriza explícitamente publicación, repositorio y tags.

La beta se valida en los entornos de referencia descritos. La versión 1.0 requiere validación de operación sostenida, revisión de seguridad adicional, estabilización de interfaces y cumplimiento de criterios no funcionales documentados.

## 16. ADR y decisiones pendientes

| ADR | Decisión propuesta | Razón |
|---|---|---|
| ADR-01 | Monolito modular Next.js/Payload | Reutilizar base actual y simplificar despliegue |
| ADR-02 | PostgreSQL como persistencia única de referencia | Integridad transaccional, migraciones existentes y portabilidad |
| ADR-03 | Docker como distribución principal, npm como alternativa | Mismo runtime en distintos proveedores |
| ADR-04 | Una tienda por instalación | Evitar complejidad multi-tenant prematura |
| ADR-05 | Local/S3 y Stripe opcional detrás de contratos | Eliminar dependencia obligatoria de R2/Stripe |
| ADR-06 | Separar repo privado del release público | Proteger el historial del repositorio original y revisar los derechos sobre sus recursos |
| ADR-07 | API versionada, no base compartida con futuras apps | Evolución independiente del ecosistema |
| ADR-08 | Tarjeta con Stripe PaymentIntents en beta, SPEI en P2 | Validar primero cobro, conciliación y stock con un método de pago |
| ADR-09 | Lanzamiento con instalación limpia y pruebas de actualización y restauración con datos sintéticos | Verificar las migraciones y los respaldos de una instalación nueva de ComElect |
| ADR-10 | Código fuente disponible, uso comercial en tienda propia y SaaS de pago sujeto a autorización | Permitir que los comerciantes vendan con ComElect y reservar su oferta como servicio comercial a terceros |

El titular debe confirmar los derechos de distribución y aprobar el texto definitivo de la licencia conforme a ADR-10. La disponibilidad de `pochtlan/comelect` en GitHub y GHCR se comprueba antes de publicar. En F1 se documentan y prueban los casos de impuestos y envío para México conforme a la sección 7.4.

En F0 se validan las versiones exactas de Node.js y PostgreSQL y el punto de partida reproducible. En F1 se verifica el plazo configurable de las reservas, se prueba cuándo aparece el aviso en el panel y se fija la frecuencia de las consultas de conciliación. Las reglas de reserva para SPEI y los objetivos operativos finales se revisan en sus fases respectivas.

## 17. Instrucciones de ejecución para agentes de desarrollo

Usar este SDD como especificación. Antes de cada fase, revisar código actual y abrir un plan de cambios con requisitos/IDs afectados, riesgos y pruebas. Comenzar por F0 y F1. Mantener compatibilidad razonable, introducir migraciones aditivas, usar datos sintéticos y Stripe sandbox. Verificar y registrar resultados reales de las pruebas y mantener los secretos protegidos. La publicación de imágenes y los cambios de nombre, historial o visibilidad del repositorio requieren aprobación explícita.

Cada PR debe incluir: alcance, cambios, decisiones, pruebas ejecutadas y resultados reales, migraciones/rollback, impacto en despliegue y checklist de aceptación correspondiente. Si una dependencia o requisito impide avanzar, documentar bloqueo y alternativas en vez de omitir la validación. Actualizar este SDD mediante ADR cuando se apruebe una desviación. La definición de terminado es el criterio de salida de cada fase más las pruebas aplicables, no solamente código que compila.

---

El documento recoge una revisión estática del repositorio. La ejecución de pruebas, migraciones y despliegues, la auditoría de historial y dependencias y la autorización de publicación corresponden a las fases descritas.
