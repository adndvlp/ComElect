# Eventos salientes de ComElect

Configura `COMMERCE_WEBHOOK_URL` con la URL HTTPS del receptor y `COMMERCE_WEBHOOK_SECRET` con un secreto aleatorio de al menos 32 caracteres, compartido con el receptor. La configuración admite un destino por instalación. En desarrollo se acepta HTTP para loopback. El destino lo configura quien opera la instalación.

ComElect guarda los eventos en PostgreSQL dentro de la transacción que cambia el pedido, el catálogo o el inventario. Los cambios anteriores a la migración se consultan mediante la [exportación administrativa](operations.md#exportación-de-datos). Los eventos nuevos quedan pendientes hasta la confirmación del receptor, incluso si el destino está deshabilitado. Elimina ambas variables para suspender el envío.

## Contrato v1

El cuerpo JSON contiene `id` (UUID del evento), `source` (UUID de instalación), `type`, `subject`, `sequence` (entero decimal como cadena), `occurredAt` (UTC) y `data`. Identifica una entidad mediante la pareja `source` y `subject`. Sus IDs numéricos coinciden con los de la API y la exportación de esa instalación.

| Evento | Cuándo se genera | Campos de `data` |
| --- | --- | --- |
| `commerce.order.created.v1` | Se confirma la creación del pedido | `orderId`, `amountMinor`, `currency` |
| `commerce.order.paid.v1` | El pago queda confirmado por primera vez | `orderId`, `amountMinor`, `currency` |
| `commerce.order.fulfilled.v1` | El pedido pasa a enviado o directamente a entregado | `orderId`, `status` |
| `commerce.product.updated.v1` | Se crea o cambia un producto o una variante del catálogo | `productId` |
| `commerce.stock.changed.v1` | Cambian las existencias físicas o reservadas de una variante | `productId`, `variantId`, `onHand`, `available` |

`subject` tiene el formato `order:<id>`, `product:<id>` o `variant:<id>`. `amountMinor` se expresa en unidades menores de la moneda y puede ser nulo para un pedido histórico sin ese dato. El evento de stock incluye el valor final de la transacción. Ningún evento lleva nombres, correos, direcciones, datos de tarjeta ni credenciales.

## Firma y confirmación

El receptor recibe un `POST` con `Content-Type: application/json` y estas cabeceras.

- `Comelect-Webhook-Timestamp` contiene los segundos Unix del intento de entrega.
- `Comelect-Webhook-Signature` contiene `v1=` seguido del HMAC-SHA256 en hexadecimal de `timestamp + "." + cuerpo original`.

Verifica la firma con comparación de tiempo constante y rechaza una marca de tiempo que difiera más de cinco minutos. Puedes reutilizar `verifyWebhook` y el tipo `CommerceEvent` del [contrato TypeScript](../src/integrations/events/contract.ts).

Guarda el par `(source, id)` en la misma transacción que los efectos del evento y devuelve un estado 2xx tras confirmar la escritura, incluidos los duplicados. La entrega es al menos una vez y puede llegar fuera de orden. Para aplicar instantáneas de stock, guarda la mayor `sequence` por variante y compara como `BigInt`. Para pedidos, registra los hitos por separado.

ComElect reintenta tras un error de red, un tiempo de espera superior a diez segundos o una respuesta fuera de 2xx. El primer reintento se programa al minuto y el intervalo crece hasta una hora. El ID y el cuerpo se conservan en cada intento. Una entrega confirmada se elimina de la cola. Tras un reinicio, se retoman las entregas pendientes.

## Respaldo y recuperación

La cola y el identificador de instalación se respaldan con PostgreSQL. Deja las variables del webhook vacías al validar una restauración aislada. Antes de reanudar una instalación restaurada a un punto anterior, concilia el estado y las secuencias con el receptor. Una restauración puede reenviar entregas confirmadas después de la toma de la copia.

Si el receptor acumula errores o permanece deshabilitado, revisa el tamaño y la antigüedad de la cola con `SELECT count(*), min(occurred_at) FROM commerce_outbox;`.
