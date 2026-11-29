import { defineConfig } from "@playwright/test";
import { controlOrigin, shopOrigin } from "./tests/browser/network.js";

const mobile = process.env.COMELECT_TEST_VIEWPORT === "mobile";
const visual = process.env.COMELECT_VISUAL === "1";
const browser = process.env.COMELECT_TEST_BROWSER ?? "chromium";
if (browser !== "chromium" && browser !== "firefox" && browser !== "webkit") {
  throw new Error("COMELECT_TEST_BROWSER must be chromium, firefox or webkit.");
}

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 180_000,
  updateSnapshots: process.env.CI ? "none" : "missing",
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["junit", { outputFile: `test-results/${browser}-${mobile ? "mobile" : "desktop"}.xml` }],
    ["html", { outputFolder: `playwright-report/${browser}-${mobile ? "mobile" : "desktop"}`, open: "never" }]],
  outputDir: `test-results/${browser}-${mobile ? "mobile" : "desktop"}`,
  snapshotPathTemplate: "{testDir}/snapshots/{projectName}/{arg}{ext}",
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { animations: "disabled", caret: "hide", maxDiffPixelRatio: 0.003 },
  },
  use: {
    baseURL: shopOrigin,
    ignoreHTTPSErrors: true,
    launchOptions: visual || browser === "chromium" ? { args: ["--ignore-certificate-errors"] } : {},
    browserName: visual ? "chromium" : browser,
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
    colorScheme: "light",
    reducedMotion: "reduce",
    actionTimeout: 10_000,
    navigationTimeout: 25_000,
    serviceWorkers: "block",
    trace: "retain-on-failure",
  },
  projects: [mobile
    ? { name: "mobile", use: { viewport: { width: 390, height: 844 }, hasTouch: true } }
    : { name: "desktop", use: { viewport: { width: 1280, height: 800 } } }],
  webServer: {
    command: "node --import tsx tests/browser/server.ts",
    url: controlOrigin + "/ready",
    reuseExistingServer: false,
    timeout: 120_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 12000 },
    stderr: "pipe",
  },
});
