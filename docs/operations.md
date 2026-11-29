# Operación de ComElect

Sigue la [instalación](../README.md) para el primer arranque. En cada entorno configura `APP_URL` con el origen HTTPS canónico y proporciona `DATABASE_URI` y `PAYLOAD_SECRET` mediante el gestor de secretos de la plataforma. Ejecuta `npm run migrate` como tarea única antes de iniciar las réplicas. El proceso de la tienda comprueba que el esquema esté listo al iniciar.

## Respaldo

La copia de recuperación contiene PostgreSQL, los archivos de medios, la versión de la aplicación y su configuración operativa. Guarda por separado el valor de `PAYLOAD_SECRET` y los secretos de los proveedores. Usa almacenamiento cifrado, permisos limitados y un calendario de pruebas de restauración.

1. Bloquea escrituras y detén las réplicas y las tareas de ComElect durante la toma de la copia. Así el catálogo y los medios representan el mismo momento. Conserva el registro de los pagos pendientes para conciliarlos cuando vuelva la tienda.
2. Configura `PGHOST`, `PGPORT`, `PGUSER` y `PGDATABASE`. Proporciona la contraseña con un archivo con permisos `0600` indicado en `PGPASSFILE`.
3. Usa herramientas PostgreSQL 16 o de una versión compatible con el servidor. Guarda el dump y un manifiesto con sumas SHA-256, versión de PostgreSQL, versión o digest de la aplicación y fecha.

   ```sh
   umask 077
   pg_dump --format=custom --file=comelect.dump
   pg_restore --list comelect.dump > comelect.dump.list
   ```

4. Para almacenamiento local, archiva el contenido del volumen o del directorio `MEDIA_PATH`. Para S3, guarda los objetos usando versionado, replicación o una exportación del bucket. Conserva la relación entre la clave de cada objeto y su versión o checksum. Incluye los tamaños de imagen generados por Payload.
5. Comprueba que el archivo y los medios estén completos, guarda la copia fuera del servidor y reactiva el servicio. Stripe puede reenviar webhooks durante la recuperación. Conserva el secreto del endpoint y concilia las reservas pendientes antes de restablecer el tráfico.

## Restauración y verificación

1. Prepara una base de datos vacía y un directorio o bucket nuevos. Registra la procedencia de la copia y verifica las sumas antes de restaurar.
2. Ejecuta el siguiente comando con `PGDATABASE` apuntando a la base nueva. El rol que ejecuta ComElect debe ser dueño de los objetos restaurados o tener los permisos correspondientes.

   ```sh
   pg_restore --exit-on-error --no-owner --no-privileges --dbname="$PGDATABASE" comelect.dump
   ```

3. Recupera los medios del mismo punto de respaldo. Conserva las claves originales y verifica checksums y permisos de lectura. Configura el secreto de Payload guardado con la copia.
4. Arranca primero en un entorno aislado con `PAYMENT_PROVIDER=none`, el correo deshabilitado y las variables de [webhooks salientes](commerce-events.md#respaldo-y-recuperación) vacías. Ejecuta la versión de la aplicación que creó la copia o aplica la actualización descrita debajo.
5. Comprueba `/api/v1/commerce/health/live` y `/api/v1/commerce/health/ready`, abre el panel, revisa un pedido histórico y su moneda, una variante y sus existencias, y descarga medios desde la tienda. Para recuperar tráfico real, valida primero credenciales, origen, webhook y conciliación de pagos.

## Actualizaciones

Registra el digest anterior y lee los cambios de la nueva versión. Restaura una copia en un entorno aislado y prueba allí la migración, el inicio y los recorridos básicos. Antes del cambio definitivo, conserva un respaldo recuperable y detén escrituras si la migración lo requiere.

En Compose, actualiza la imagen, ejecuta `docker compose run --rm migrate` y arranca `app` cuando termine correctamente. En una plataforma administrada, usa `npm run migrate` como tarea de publicación de la misma imagen que inicia con `npm start`. Comprueba la preparación y una operación de lectura después del despliegue.

Si falla la migración, mantén cerrado el tráfico y conserva el diagnóstico. Si el esquema sigue siendo compatible, vuelve al digest anterior. Si cambió de forma incompatible, restaura DB y medios del mismo punto. Revisa pedidos y eventos posteriores a la copia antes de reabrir el servicio para evitar perder operaciones de clientes.

## Exportación de datos

Una sesión de administrador puede descargar JSON v1 desde `GET /api/v1/commerce/export/{resource}`. Los recursos son `products`, `product-variants`, `categories` y `orders`. El parámetro `limit` admite de 1 a 100 registros. Envía el valor de `next` como `after` en la siguiente solicitud y termina cuando `next` sea `null`. Los resultados se ordenan por ID y las relaciones se representan con IDs. Para obtener un conjunto que corresponda a un único momento, evita cambios durante la descarga.

La exportación de pedidos incluye el número, el estado, las cantidades y los importes históricos. El campo `currency` identifica la moneda y `totalMinor` expresa el importe en su unidad menor cuando existe en el registro. Consulta los campos y respuestas de [OpenAPI](openapi.yaml). Usa el respaldo de PostgreSQL y medios para recuperar una instalación completa.

## Matriz de despliegue

| Destino | Configuración | Comprobación |
| --- | --- | --- |
| Proceso local | PostgreSQL, medios locales y modo catálogo | Instalación limpia, reinicio, salud, medios y restauración en la suite de integración |
| Proceso local | PostgreSQL, S3 compatible, Stripe y SMTP simulados | Retención de medios en reinicio, webhooks firmados, confirmación y rastreo |
| Docker Compose | Imagen local, PostgreSQL 16 y volumen local | Smoke de CI para la misma imagen tras recrear el contenedor, migración fallida y pérdida de conexión a la base |
| VPS | Imagen por digest, PostgreSQL y volumen local detrás de proxy HTTPS | Verificar migración, reinicio y recuperación de un respaldo en un host autorizado |
| PaaS | Mismo digest, PostgreSQL administrado, S3 compatible y tarea de migración | Verificar preparación, reinicio y compras de invitado y cliente con Stripe sandbox en un servicio autorizado |
