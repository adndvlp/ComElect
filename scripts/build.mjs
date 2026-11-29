import { runProgram } from "./next-process.mjs";

const env = { ...process.env, COMELECT_BUILD: "1", NEXT_TELEMETRY_DISABLED: "1" };
try {
  const args = process.argv.slice(2);
  const command = args[0] === "--types" ? "generate:types" : "generate:importmap";
  const code = await runProgram(["node_modules/payload/bin.js", command], env);
  process.exitCode = code || (command === "generate:types" ? 0
    : await runProgram(["node_modules/next/dist/bin/next", "build", ...args], env));
} catch {
  console.error("No se pudo iniciar la compilación.");
  process.exitCode = 1;
}
