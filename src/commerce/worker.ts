import { getPayload } from "payload";
import config from "@/payload.config";
import { reconcileCheckouts } from "./checkout";
import { stripeProvider } from "./stripe";

let started = false;

export function startCommerceWorker() {
  if (started) return;
  const provider = stripeProvider();
  started = true;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await reconcileCheckouts(await getPayload({ config }), provider);
    } catch {
      console.error("Commerce reconciliation could not run");
    } finally {
      running = false;
    }
  };
  setInterval(() => void tick(), 60_000).unref();
  void tick();
}
