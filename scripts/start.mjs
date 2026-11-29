import { constants } from "node:fs";
import { access, mkdir } from "node:fs/promises";
import { ConfigurationError, readRuntimeConfig } from "../src/config/runtime.ts";
import { databaseReady } from "../src/config/readiness.ts";
import { loadRuntimeEnvironment, runProgram } from "./next-process.mjs";

process.env.NODE_ENV ??= "production";
loadRuntimeEnvironment();
try {
  const config = readRuntimeConfig();
  if (!await databaseReady(config.databaseURI)) {
    throw new Error("La base de datos no está lista. Ejecuta npm run migrate antes de iniciar.");
  }
  if (config.storage.driver === "local") {
    try {
      await mkdir(config.storage.directory, { recursive: true });
      await access(config.storage.directory, constants.R_OK | constants.W_OK | constants.X_OK);
    } catch {
      throw new ConfigurationError("MEDIA_PATH");
    }
  }
  process.exitCode = await runProgram([
    "node_modules/next/dist/bin/next", "start",
    "--hostname", config.hostname, "--port", String(config.port), ...process.argv.slice(2),
  ]);
} catch (error) {
  console.error(error instanceof ConfigurationError || error?.message?.startsWith("La base de datos")
    ? error.message : "No se pudo iniciar ComElect.");
  process.exitCode = 1;
}
