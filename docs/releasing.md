# Preparación y publicación de la beta

## Revisar el candidato

La publicación parte de una instantánea del repositorio de desarrollo en un repositorio de distribución separado. Revisa archivos y recursos, licencias y atribuciones, historial y otras referencias. Confirma con el titular el derecho a distribuirlos y el texto aprobado de `LICENSE`. En `package.json`, registra `SEE LICENSE IN LICENSE`.

El archivo `.gitattributes` excluye la documentación de desarrollo y los recursos que quedan fuera del candidato. Genera la instantánea desde un commit revisado mediante `git archive`. Conserva el historial original en el repositorio de desarrollo y los avisos pertinentes en la instantánea.

Comprueba que la versión del paquete coincida con el tag beta y que el asunto de su commit contenga `[deploy]`. Verifica que finalicen los jobs de pruebas y capturas para el SHA de distribución. Revisa las dependencias, los secretos y los artefactos. Comprueba también una compra invitada y otra autenticada con Stripe sandbox y su webhook, la restauración de datos y los despliegues de referencia. Consulta la [matriz de operación](operations.md).

## Autorizar y publicar

La persona titular confirma el repositorio, el SHA y el tag. En el repositorio autorizado, configura la variable `COMELECT_RELEASE_REPOSITORY`, protege la creación o actualización de tags de beta y asigna revisores al entorno `beta-release`. Habilita los reportes privados de vulnerabilidades. [Entornos de GitHub Actions](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).

Ejecuta manualmente **Release beta** usando el tag anotado como referencia del workflow y proporciona ese mismo tag y el SHA aprobado. El commit del tag debe pertenecer a la rama predeterminada. El workflow comprueba la licencia, el árbol de publicación, el tag y la ejecución satisfactoria de la suite del SHA. Prueba migración y arranque con la imagen que enviará a GHCR.

GitHub publica el prerelease, el código fuente, la imagen Docker para Linux amd64, su digest, el SBOM y las sumas SHA-256. La procedencia y el SBOM quedan atestiguados sobre el digest de la imagen. [Atestaciones de GitHub](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations).

## Instalar la beta publicada

Identifica el digest en `image-digest.txt` y verifica los archivos descargados con `sha256sum -c SHA256SUMS`. Puedes cargar la imagen descargada con `docker load --input comelect-0.1.0-beta.1-linux-amd64.tar.gz` o descargarla de GHCR por digest si tienes acceso al registro. Ejecuta la migración con esa misma imagen antes de levantar el proceso web. Consulta la [guía de operación](operations.md) para respaldos, actualizaciones y recuperación.
