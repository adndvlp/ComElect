# Pochtlan ComElect

Tienda configurable con catálogo, variantes, carrito, pedidos y administración en Payload. El catálogo y la cuenta de compradores pueden operar sin Stripe ni SMTP.

## Desarrollo local

Usa Node.js 24 y PostgreSQL 16. Copia `.env.example` a `.env.local` y configura `DATABASE_URI`, `APP_URL` y un `PAYLOAD_SECRET` aleatorio. Exporta esas variables también en la terminal que ejecuta las migraciones y el catálogo de demostración.

```bash
npm ci
npm run migrate
npm run dev
```

Para la primera cuenta, configura `BOOTSTRAP_CODE` con un valor aleatorio de al menos 32 caracteres y `BOOTSTRAP_EXPIRES_AT` con una fecha futura en UTC. Abre `/admin` y usa el código en el formulario de alta. Puedes retirar las variables después de crear la cuenta.

## Configurar la tienda

1. En **Configuración del Sitio**, define la marca, el idioma, el país, la moneda y las políticas.
2. En **Productos**, crea el catálogo. Cada producto tiene una variante base con las existencias del producto. En **Variantes**, agrega combinaciones como color y material, con SKU, precio en unidades menores y existencias propias.
3. Si un producto heredado tiene tallas y stock global, cuenta cuánto corresponde a cada variante, captura esas cantidades y reduce o desactiva la variante base. La migración conserva el stock global en la base.
4. Revisa el envío fijo o el umbral de envío gratuito, la tasa de impuesto y la reserva. El checkout admite envíos a México.
5. Para habilitar pagos, configura Stripe y la URL del webhook. Para habilitar compra invitada, configura además SMTP. Consulta [la guía de despliegue](RAILWAY-DEPLOY.md).

El catálogo admite MXN, USD y JPY. Para cambiar la moneda base, archiva primero los productos activos, cambia la moneda en Región y Envío, captura los importes de envío y marca su confirmación. Actualiza la moneda y el precio de cada variante antes de volver a activar el catálogo. El cambio conserva los importes y la moneda de los pedidos existentes.

El catálogo de demostración es opcional, está en MXN y no necesita subir imágenes:

```bash
COMELECT_DEMO_SEED=1 npm run seed:demo
```

Los enlaces para invitados vencen a los siete días. El invitado puede solicitar otro con el número y correo de su compra. Cuando se entrega el nuevo enlace, los anteriores quedan revocados. Para correo en producción, usa `smtps://` o SMTP con STARTTLS y fija el remitente en `MAIL_FROM`.

## Pruebas

`npm run test:ci` ejecuta la suite. GitHub Actions ejecuta las comprobaciones de cada commit cuyo asunto contiene `[deploy]`.

La [especificación](SDD-Pochtlan-ComElect.md) describe las fases restantes de infraestructura, calidad y publicación.
