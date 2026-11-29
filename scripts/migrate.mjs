import { ConfigurationError, readRuntimeConfig } from "../src/config/runtime.ts";
import { databaseProbe, migrationSchemaReady } from "../src/config/readiness.ts";
import { loadRuntimeEnvironment, runProgram } from "./next-process.mjs";

loadRuntimeEnvironment();
let connection;
try {
  connection = databaseProbe(readRuntimeConfig().databaseURI);
  await connection.connect();
  const { rows: [result] } = await connection.query("SELECT pg_try_advisory_lock(2133534011) AS acquired");
  if (!result.acquired) {
    console.error("Ya se está ejecutando una migración para esta base de datos.");
    process.exitCode = 1;
  } else {
    const code = await runProgram(["node_modules/payload/bin.js", "migrate", ...process.argv.slice(2)]);
    if (code !== 0) {
      process.exitCode = code;
    } else if (!await migrationSchemaReady(connection)) {
      console.error("La base de datos quedó con migraciones pendientes.");
      process.exitCode = 1;
    }
  }
} catch (error) {
  console.error(error instanceof ConfigurationError ? error.message : "No se pudo verificar o migrar la base de datos.");
  process.exitCode = 1;
} finally {
  await connection?.end().catch(() => {});
}
