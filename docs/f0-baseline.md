# Línea base de ComElect

Se trabajó sobre `public-refactor` desde `c96ff60`. La comparación usa `main` en `e0e11dd`. La rama activa ya incorporaba los cambios de `csr` en `a2b003f`, incluidas las pruebas de Vitest y la inicialización de Stripe bajo demanda.

## Inventario para la beta

- `app/(frontend)` y `src/components` contienen la tienda, el carrito y el checkout. `app/(payload)` y `src/payload` contienen el panel, las APIs, las colecciones y los permisos.
- `src/migrations` registra 16 migraciones PostgreSQL. El build consulta la base al generar las páginas estáticas. El hook de sincronización de productos inicializa Stripe al cargar la configuración y requiere un valor de prueba para compilar.
- `src/lib` y `src/payload/access` contienen seis archivos de pruebas unitarias de Vitest. La cobertura de navegador y las simulaciones de proveedores están especificadas para las fases siguientes.
- `public` incluye recursos de MR.V y de la plantilla Next.js. `src/data/players.json` incluye datos del catálogo original. El repositorio carece de un archivo `LICENSE` versionado. La revisión para publicar debe confirmar los derechos del código y de esos recursos según la sección 8.2 del SDD.

## Verificación local

Se usaron Node.js 24.22.3, npm 11.19.1 y PostgreSQL 16.11 en una base temporal vacía. El CI fija Node.js 24.22.3 y PostgreSQL 16.16. El build se verificó en una copia del commit de referencia con credenciales ficticias, una vez aplicadas las migraciones.

| Comprobación | Resultado |
|---|---|
| `npm run test:ci` | 59 pruebas de Vitest y 6 pruebas del disparador de CI aprobadas |
| `npm run typecheck` | Aprobado |
| `npm run migrate` | 16 migraciones aplicadas desde una base vacía |
| `npm run build` | Aprobado con la base temporal |
| `npm run lint -- scripts/ci` | Aprobado |
| `npm run lint` en `c96ff60` | 44 errores de `@typescript-eslint/no-explicit-any` y 99 advertencias preexistentes |

El workflow [Tests](../.github/workflows/tests.yml) selecciona los commits cuyo título contiene `[deploy]`, ejecuta las comprobaciones por SHA y guarda su informe de Vitest. En F0 el lint obligatorio cubre los scripts del CI. Incorporar el lint completo como comprobación obligatoria requiere corregir primero los errores registrados arriba. La ejecución en GitHub se verifica con el primer push que incluya un commit marcado.
