export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.PAYMENT_PROVIDER === "stripe") {
    const { startCommerceWorker } = await import("./src/commerce/worker");
    startCommerceWorker();
  }
}
