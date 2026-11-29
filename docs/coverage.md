# Matriz de pruebas de ComElect

La suite usa tiendas sintéticas. Playwright inicia dos procesos del mismo build, uno con pagos y correo simulados y otro en modo catálogo. PostgreSQL usa una base nueva por ejecución del navegador. La tienda de prueba usa HTTPS local para comprobar las cookies seguras en los tres motores. Chromium toma las capturas y las pruebas funcionales se configuran para Chromium, Firefox y WebKit.

## Interfaz

| Vistas | Rol y estados | Pruebas |
| --- | --- | --- |
| Inicio, catálogo y detalle | Público. Destacados, búsqueda, sin resultados, producto inexistente y variante seleccionada | `storefront.spec.ts`, referencias ES y EN |
| Acerca de y cuatro políticas | Público. Navegación y contenido configurado | `storefront.spec.ts`, referencias ES y EN |
| Registro e inicio de sesión | Público. Alta, credenciales incorrectas e inicio correcto | `storefront.spec.ts` y `checkout-postgres.test.ts` |
| Cuenta e historial | Invitado y cliente. Cuenta vacía, pedido pagado visible y cierre de sesión | `storefront.spec.ts` y `checkout-postgres.test.ts` |
| Carrito | Invitado y cliente. Vacío, variante agregada, limpieza después del pago | `storefront.spec.ts`, `checkout-ui.test.tsx` y `cart-logic.test.ts` |
| Checkout | Invitado y cliente. Carga del carrito, carrito vacío, inicio de sesión requerido, dirección, cotización, envío cero, rechazo y reintento | `storefront.spec.ts`, `checkout-ui.test.tsx`, `checkout-pricing.test.ts` y `checkout-postgres.test.ts` |
| Confirmación | Comprador. Referencia ausente, verificación pendiente y pago confirmado | `storefront.spec.ts`, `checkout-ui.test.tsx` y `payment-state.test.ts` |
| Rastreo | Público y comprador. Formulario, enlace recibido en otro navegador, token inválido y renovación | `storefront.spec.ts` y `checkout-postgres.test.ts` |
| Panel | Administrador. Instalación, dashboard, configuración, productos, variantes, pedidos, categorías, medios y usuarios | `storefront.spec.ts`, `commerce-security.test.ts`, `checkout-postgres.test.ts` y `media-storage-postgres.test.ts` |
| Modo catálogo | Público. Detalle de producto y checkout deshabilitado | `storefront.spec.ts` y `runtime-restart.test.ts` |

## Backend

Las rutas de la API de comercio usan el prefijo `/api/v1/commerce`.

| Endpoints o módulos | Rol, entradas y estados | Pruebas |
| --- | --- | --- |
| `GET /products`, `GET /products/{slug}`, `GET /settings/public` y variantes | Público, editor y administrador. Consultas, existencia, moneda y filtrado de campos | `storefront.spec.ts`, `store-generalization.test.ts`, `commerce-security.test.ts` y `checkout-postgres.test.ts` |
| `/api/users/create`, `/api/users/login`, `/api/users/logout`, `/api/users/me` y `/api/users/orders` | Visitante, cliente y administrador. Inicio inválido, acceso propio y bloqueo de elevación de rol | `storefront.spec.ts` y `checkout-postgres.test.ts` |
| `/api/cart`, `/api/cart/settle` y reglas del carrito | Invitado y cliente. Cantidad, identidad de variante y retiro de la línea pagada | `cart-logic.test.ts`, `checkout-ui.test.tsx` y `storefront.spec.ts` |
| `POST /checkout/quote`, `POST /checkout`, `GET /orders/{id}` y precios | Invitado y cliente. Límites de entrada, impuestos incluidos, envío cero, stock concurrente y dueño del pedido | `commerce-http.test.ts`, `checkout-pricing.test.ts`, `checkout-postgres.test.ts` y `storefront.spec.ts` |
| `POST /webhooks/stripe` y conciliación | Proveedor. Firma, ámbito, importes, moneda, eventos repetidos, fuera de orden, vencimiento y reembolsos | `checkout-postgres.test.ts`, `payment-state.test.ts` y `storefront.spec.ts` |
| Webhooks salientes | Receptor HTTP de prueba. Firma, caducidad, reversión de transacciones, cobro duplicado, dos procesos de entrega, reintento y arranque con eventos pendientes | `commerce-event-contract.test.ts`, `commerce-outbox-postgres.test.ts` y `runtime-restart.test.ts` |
| `POST /orders/track`, `POST /orders/track/resend` y SMTP | Invitado. Respuesta genérica, fallo de entrega, reintento, revocación, vencimiento y consulta sin sesión | `checkout-postgres.test.ts`, `runtime-restart.test.ts` y `storefront.spec.ts` |
| `GET /export/{resource}` | Administrador. Catálogo, pedidos, autorización, paginación e importes históricos | `storefront.spec.ts` |
| REST, GraphQL y Local API de Payload | Público, cliente, editor y administrador. Escrituras restringidas, campos protegidos, aislamiento y primer administrador | `commerce-security.test.ts`, `access/index.test.ts` y `checkout-postgres.test.ts` |
| Cargas y lectura de medios | Público y staff. Archivo registrado, rango, miniaturas, permisos y borrado en local y S3 | `media-storage-postgres.test.ts` y `runtime-restart.test.ts` |
| `GET /health/live`, `GET /health/ready`, arranque, migración y restauración | Operador. PostgreSQL disponible y caído, bloqueo de migración, actualización de datos históricos, reinicio, secretos en ejecución y copia recuperada | `runtime-config.test.ts`, `runtime-restart.test.ts`, `migration-upgrade.test.ts` y `scripts/ci/compose-smoke.sh` |
| `/api/create-payment-intent`, `/api/orders/create`, `/api/site-settings` y `/api/track-order` | Bloqueo de creación antigua, configuración pública y rastreo restringido | `checkout-postgres.test.ts` y `storefront.spec.ts` |
| Contrato HTTP | Inventario de rutas de la tienda, esquemas y controles de acceso | [OpenAPI](openapi.yaml) y `scripts/ci/openapi.test.mjs` |

Vitest publica cobertura de sentencias, ramas y líneas por módulo. Los informes de unidad e integración quedan en `coverage/` y `coverage/integration/`. Los procesos de Next iniciados externamente por Playwright y por el ensayo de recuperación se comprueban mediante sus respuestas. Sus líneas quedan fuera de la instrumentación de Vitest.

## Referencias visuales

Las referencias se generan con el Chromium headless incluido en el lockfile, macOS 27 arm64, zona `America/Mexico_City`, color claro y escalado de un píxel. Se prueban vistas de 1280 × 800 y 390 × 844. Los identificadores y fechas generados en cada compra se enmascaran donde aparecen. Los montos, estados, errores y el diseño se comparan con la captura.

Actualiza las referencias con `npm run test:visual -- --update-snapshots` en el entorno de referencia. Revisa las PNG nuevas y sus diferencias antes de confirmar el cambio. Los resultados de Playwright incluyen trazas de fallos y capturas esperadas, reales y de diferencia. [Comparaciones visuales en Playwright](https://playwright.dev/docs/test-snapshots). [Imagen de macOS usada en CI](https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md).

## Ejecución

Usa una base desechable existente de PostgreSQL 16 en `127.0.0.1`, denominada `comelect_ci`, con permiso de crear bases temporales. Instala `pg_dump`, `pg_restore` y OpenSSL. Proporciona la URI de pruebas en `DATABASE_URI` para migrar y en `COMMERCE_TEST_DATABASE` para las suites. Los proveedores externos se simulan con servicios locales.

```sh
npm ci
npm run typecheck
npm run lint
npm run migrate
npm run build
npm run test:ci
npm run test:integration
npx playwright install --only-shell chromium
npm run test:e2e
npm run test:visual
```

Para probar otro motor instala su navegador con Playwright y selecciona `COMELECT_TEST_BROWSER=firefox` o `COMELECT_TEST_BROWSER=webkit`. GitHub Actions ejecuta las suites para cada SHA cuyo asunto contiene `[deploy]` y guarda los resultados. El check agregado se llama `Marked commit checks`.
