import { spawnSync } from "node:child_process";

const [suite, ...args] = process.argv.slice(2);
if (!process.env.COMMERCE_TEST_DATABASE) {
  throw new Error("Set COMMERCE_TEST_DATABASE to an isolated PostgreSQL fixture before running this suite.");
}

function run(bin, command, overrides) {
  const result = spawnSync(process.execPath, [bin, ...command], {
    stdio: "inherit", env: { ...process.env, ...overrides },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
}

if (suite === "integration") {
  const vitest = "node_modules/vitest/vitest.mjs";
  run(vitest, ["run", "--reporter=default", "--reporter=junit", "--outputFile.junit=test-results/runtime.xml",
    "tests/runtime-restart.test.ts", ...args], { COMMERCE_TEST_RUNTIME: "1", COMMERCE_TEST_RESTORE: "1" });
  run(vitest, ["run", "--coverage", "--coverage.reportsDirectory=coverage/integration",
    "--reporter=default", "--reporter=junit", "--outputFile.junit=test-results/integration.xml",
    "tests/checkout-postgres.test.ts", "tests/commerce-outbox-postgres.test.ts", "tests/media-storage-postgres.test.ts",
    "tests/migration-upgrade.test.ts", ...args],
  { COMMERCE_TEST_STORAGE_DRIVER: "local" });
  run(vitest, ["run", "--reporter=default", "--reporter=junit", "--outputFile.junit=test-results/s3.xml",
    "tests/media-storage-postgres.test.ts", ...args], { COMMERCE_TEST_STORAGE_DRIVER: "s3" });
} else if (suite === "e2e" || suite === "visual") {
  const browser = suite === "visual" ? "chromium" : process.env.COMELECT_TEST_BROWSER ?? "chromium";
  const viewports = process.env.COMELECT_TEST_VIEWPORT ? [process.env.COMELECT_TEST_VIEWPORT] : ["desktop", "mobile"];
  for (const viewport of viewports) {
    run("node_modules/@playwright/test/cli.js", ["test", ...args], {
      COMELECT_VISUAL: suite === "visual" ? "1" : "0", COMELECT_TEST_BROWSER: browser, COMELECT_TEST_VIEWPORT: viewport,
    });
  }
} else {
  throw new Error("Unknown test suite.");
}
