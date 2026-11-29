# ComElect beta

- Catálogo configurable, variantes con existencias, pedidos y administración en Payload.
- Compra invitada y autenticada con tarjeta vía Stripe y rastreo por correo.
- Modo catálogo sin pagos ni correo. Almacenamiento en disco o S3 compatible.
- Instalación con PostgreSQL y Docker Compose, migraciones verificadas y guía de recuperación.

El checkout admite envíos a México. La beta incluye pagos con tarjeta. Las instalaciones operan una tienda por instancia. Para integrar pagos, configura un endpoint de Stripe y comprueba el checkout con credenciales de prueba antes de habilitar cobros.

Consulta el README, OpenAPI y la guía de operación incluidos en el código fuente. La publicación incluye la imagen Docker para Linux amd64, su digest, el SBOM y las sumas SHA-256 de los archivos.
