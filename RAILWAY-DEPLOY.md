# Desplegar ComElect en Railway

El servicio web se construye con el [Dockerfile](Dockerfile). El comando previo al despliegue ejecuta el migrador con las variables de Railway. Si la migración falla, Railway detiene el despliegue. Después, el proceso web verifica el esquema y Railway comprueba el endpoint de disponibilidad. [Comandos previos al despliegue en Railway](https://docs.railway.com/deployments/pre-deploy-command)

## Configurar el servicio

1. Agrega un servicio PostgreSQL en el proyecto.
2. Conecta el repositorio como servicio web y genera un dominio HTTPS.
3. Configura las variables del servicio.

| Variable | Valor |
|---|---|
| `DATABASE_URI` | Referencia a `DATABASE_URL` del servicio PostgreSQL, por ejemplo `${{Postgres.DATABASE_URL}}` |
| `APP_URL` | Origen HTTPS del dominio de la tienda |
| `PAYLOAD_SECRET` | Valor aleatorio de 32 caracteres o más |
| `BOOTSTRAP_CODE` | Código aleatorio de al menos 32 caracteres para el alta inicial |
| `BOOTSTRAP_EXPIRES_AT` | Fecha futura de vencimiento en UTC con formato ISO 8601 |
| `STORAGE_DRIVER` | `s3` para un bucket persistente o `local` con un volumen de Railway |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT` | Bucket, región y endpoint si corresponde |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Credenciales con acceso a los objetos del bucket |
| `MEDIA_PATH` | Ruta del volumen persistente si usas `local`, por defecto `/app/data/media` |
| `PAYMENT_PROVIDER` | `none` para catálogo o `stripe` para aceptar pagos |

Railway asigna `PORT`. El proceso escucha en `0.0.0.0` y usa `/api/v1/commerce/health/ready` para declarar que puede recibir tráfico.

Cuando arranque la tienda, abre `/admin`, crea la cuenta con el código y retira las dos variables de instalación.

## Pagos y correo

Para Stripe, configura `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` y `STRIPE_WEBHOOK_SECRET` del mismo modo de Stripe. Agrega la URL `/api/v1/commerce/webhooks/stripe` bajo el dominio de la tienda y habilita estos eventos.

- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `payment_intent.processing`
- `payment_intent.canceled`
- `charge.refunded`

Para compra invitada, configura `SMTP_URL` con TLS y `MAIL_FROM` con un remitente autorizado. Al reiniciar el proceso web, las reservas vencidas y los correos pendientes se retoman desde PostgreSQL.

La [guía del repositorio](README.md) documenta el cambio desde los nombres anteriores de variables y los dos almacenamientos.
