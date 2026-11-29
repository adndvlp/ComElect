export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && (process.env.PAYMENT_PROVIDER === "stripe" || process.env.SMTP_URL)) {
    const { startCommerceWorker } = await import("./src/commerce/worker");
    startCommerceWorker();
  }
}
