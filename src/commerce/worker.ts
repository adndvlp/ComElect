import { getPayload } from "payload";
import config from "@/payload.config";
import { reconcileCheckouts } from "./checkout";
import { stripeProvider } from "./stripe";
import { mailTransport } from "./mail";
import { deliverTracking } from "./tracking";
import { paymentConfiguration } from "@/src/config/runtime";

let started = false;

export function startCommerceWorker() {
  if (started) return;
  const provider = paymentConfiguration().provider === "stripe" ? stripeProvider() : undefined;
  const mail = mailTransport();
  if (!provider && !mail) return;
  started = true;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const payload = await getPayload({ config });
      const jobs = await Promise.allSettled([
        provider && reconcileCheckouts(payload, provider),
        mail && deliverTracking(payload, mail.send, payload.config.serverURL),
      ]);
      if (jobs.some((job) => job.status === "rejected")) console.error("A commerce job will retry");
    } catch {
      console.error("Commerce reconciliation could not run");
    } finally {
      running = false;
    }
  };
  setInterval(() => void tick(), 60_000).unref();
  void tick();
}
