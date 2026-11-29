export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.COMELECT_BUILD === "1") return;
  const { readRuntimeConfig } = await import("./src/config/runtime");
  const config = readRuntimeConfig();
  if (config.payments.provider === "stripe" || config.smtp || config.commerceWebhook) {
    const { startCommerceWorker } = await import("./src/commerce/worker");
    startCommerceWorker(config.commerceWebhook);
  }
}
