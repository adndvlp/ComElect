# Pochtlan ComElect

Tienda configurable con catálogo, variantes, carrito, pedidos y administración en Payload. El catálogo y la cuenta de compradores pueden operar sin Stripe ni SMTP.

## Instalación con Docker Compose

1. Copia `.env.example` a `.env`. Genera valores distintos para `POSTGRES_PASSWORD` y `PAYLOAD_SECRET` con `openssl rand -hex 32`.
2. Para crear el primer administrador, configura un `BOOTSTRAP_CODE` aleatorio de al menos 32 caracteres y una fecha futura en `BOOTSTRAP_EXPIRES_AT` en formato ISO 8601.
3. Inicia PostgreSQL y la tienda.

```bash
docker compose up -d --build
```

La tienda abre en `http://localhost:3000` y el formulario inicial está en `/admin`. Compose espera a PostgreSQL y a la migración antes de iniciar la app. Los volúmenes `database` y `media` conservan la base y las imágenes al recrear contenedores. `docker compose down --volumes` los elimina.

El puerto web se publica en la interfaz local. Para instalar en un VPS, sitúa un proxy HTTPS delante y configura el dominio público en `APP_URL`.

## Desarrollo desde código fuente

Usa Node.js 24.22.3 y PostgreSQL 16. La distribución Compose usa PostgreSQL 16.16. Abre una base de datos, copia `.env.example` a `.env.local` y configura `DATABASE_URI`, `APP_URL` y `PAYLOAD_SECRET`.

```bash
npm ci
npm run migrate
npm run dev
```

En producción se ejecutan `npm run build`, `npm run migrate` y `npm start`. La compilación usa la configuración de esquema de Payload y puede hacerse con las credenciales vacías. Las variables del entorno de destino se leen al migrar e iniciar. Ejecuta una sola migración por release antes de actualizar los procesos web.

La imagen usa el runtime completo de Node y las dependencias de producción. Esto permite ejecutar `next start` y el migrador de Payload desde la misma imagen.

## Almacenamiento y servicios opcionales

- `STORAGE_DRIVER=local` guarda las imágenes en `MEDIA_PATH`, cuyo valor inicial es `./data/media`. En Compose, el volumen se monta en `/app/data/media`.
- Para un bucket existente, configura `STORAGE_DRIVER=s3`, `S3_BUCKET` y `S3_REGION`. Usa `S3_ENDPOINT` para R2 o MinIO. Configura `S3_FORCE_PATH_STYLE=true` cuando lo requiera el proveedor. Las credenciales pueden venir de `S3_ACCESS_KEY_ID` y `S3_SECRET_ACCESS_KEY` o de la cadena de credenciales del SDK de AWS.
- Con ambos almacenamientos, las imágenes se sirven por `/api/media/file/…`. `MEDIA_PUBLIC_URL` permite usar una base HTTPS externa de forma explícita cuando los archivos ya están publicados allí.
- `PAYMENT_PROVIDER=none` deja la tienda en modo catálogo. Configura `stripe` junto con `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` y `STRIPE_WEBHOOK_SECRET` para habilitar pagos. El correo se habilita con `SMTP_URL` y `MAIL_FROM`. Ambos se requieren para habilitar compra invitada.
- `COMMERCE_WEBHOOK_URL` y `COMMERCE_WEBHOOK_SECRET` habilitan el envío de eventos de pedidos, catálogo y stock a otro sistema. [Contrato de eventos](docs/commerce-events.md).
- `GET /api/v1/commerce/health/live` indica que el proceso web responde. `GET /api/v1/commerce/health/ready` devuelve 503 si la base no está disponible o faltan migraciones.

Para actualizar una instalación antigua con R2, conserva el bucket y activa `STORAGE_DRIVER=s3`. Las variables `R2_*` se aceptan como alias de `S3_*` y la región de R2 pasa a `auto` con los alias. `NEXT_PUBLIC_SITE_URL` y `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` se aceptan como alias de `APP_URL` y `STRIPE_PUBLISHABLE_KEY`. La ruta de medios del mismo origen reemplaza a `NEXT_PUBLIC_MEDIA_HOSTNAME`. Si luego cambias de un almacenamiento a otro, copia los objetos conservando sus nombres de archivo y las miniaturas.

## Configurar la tienda

1. En **Configuración del Sitio**, define la marca, el idioma, el país, la moneda y las políticas.
2. En **Productos**, crea el catálogo. Cada producto tiene una variante base con las existencias del producto. En **Variantes**, agrega combinaciones como color y material, con SKU, precio en unidades menores y existencias propias.
3. Si un producto heredado tiene tallas y stock global, cuenta cuánto corresponde a cada variante, captura esas cantidades y reduce o desactiva la variante base. La migración conserva el stock global en la base.
4. Revisa el envío fijo o el umbral de envío gratuito, la tasa de impuesto y la reserva. El checkout admite envíos a México.
5. Para habilitar pagos, configura Stripe y la URL del webhook. Para habilitar compra invitada, configura además SMTP. Consulta [la guía de despliegue](RAILWAY-DEPLOY.md).

El catálogo admite MXN, USD y JPY. Para cambiar la moneda base, archiva primero los productos activos, cambia la moneda en Región y Envío, captura los importes de envío y marca su confirmación. Actualiza la moneda y el precio de cada variante antes de volver a activar el catálogo. El cambio conserva los importes y la moneda de los pedidos existentes.

El catálogo de demostración es opcional, está en MXN y se puede cargar sin subir imágenes. En el entorno desde código fuente, exporta las variables de conexión de la base antes de ejecutarlo.

```bash
COMELECT_DEMO_SEED=1 npm run seed:demo
```

Los enlaces para invitados vencen a los siete días. El invitado puede solicitar otro con el número y correo de su compra. Cuando se entrega el nuevo enlace, los anteriores quedan revocados. Para correo en producción, usa `smtps://` o SMTP con STARTTLS y fija el remitente en `MAIL_FROM`.

## Pruebas

GitHub Actions ejecuta las pruebas de cada commit cuyo asunto contiene `[deploy]`. La [matriz de cobertura](docs/coverage.md) describe qué se prueba y cómo ejecutar las suites localmente.

Consulta la [API OpenAPI](docs/openapi.yaml) para las rutas públicas, el checkout y la exportación. La [guía de operación](docs/operations.md) documenta los respaldos, la restauración y las actualizaciones.

La beta admite tarjeta y envíos a México. Los límites y la distribución están en la [guía de la beta](docs/releasing.md). Consulta los [avisos de terceros](THIRD_PARTY_NOTICES.md) y la [política de seguridad](SECURITY.md).
