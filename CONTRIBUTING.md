# Contribuir a ComElect

Usa Node.js y PostgreSQL en las versiones del [README](README.md) y un entorno local con datos sintéticos. La [matriz de pruebas](docs/coverage.md) describe los comandos y casos de verificación.

Describe el problema, el resultado esperado y las pruebas realizadas en tu pull request. Si cambia una vista, actualiza sus pruebas y revisa las diferencias visuales. Si cambia una ruta, actualiza el [contrato OpenAPI](docs/openapi.yaml). Si cambia el esquema, incluye una migración y verifica la actualización desde una base existente.

El asunto de un commit con `[deploy]` activa la suite de CI para ese SHA. Usa el marcador en el commit que quieras verificar con la suite completa.

Contribuye material que tengas derecho a compartir y conserva las atribuciones correspondientes. Reporta vulnerabilidades con la [política de seguridad](SECURITY.md).
