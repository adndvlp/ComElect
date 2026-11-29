import { spawn } from "node:child_process";
import nextEnv from "@next/env";

export function loadRuntimeEnvironment() {
  nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV === "development", { info() {}, error() {} });
  // The schema-only configuration belongs to the build subprocesses.
  delete process.env.COMELECT_BUILD;
}

export function runProgram(args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { env, stdio: "inherit" });
    const interrupt = () => child.kill("SIGINT");
    const terminate = () => child.kill("SIGTERM");
    const cleanup = () => {
      process.removeListener("SIGINT", interrupt);
      process.removeListener("SIGTERM", terminate);
    };
    process.once("SIGINT", interrupt);
    process.once("SIGTERM", terminate);
    child.once("error", (error) => { cleanup(); reject(error); });
    child.once("close", (code, signal) => {
      cleanup();
      resolve(code ?? (signal === "SIGINT" ? 130 : signal === "SIGTERM" ? 143 : 1));
    });
  });
}
