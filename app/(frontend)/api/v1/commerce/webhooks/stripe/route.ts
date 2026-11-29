import { getPayload } from "payload";
import config from "@/payload.config";
import { acceptStripeEvent } from "@/src/commerce/checkout";
import { readBody, respond } from "@/src/commerce/http";
import { stripeProvider, verifyStripeEvent } from "@/src/commerce/stripe";

export async function POST(request: Request) {
  return respond(async () => {
    const provider = stripeProvider();
    const body = await readBody(request, 512_000);
    const event = verifyStripeEvent(provider, body, request.headers.get("stripe-signature"));
    await acceptStripeEvent(await getPayload({ config }), provider, event);
    return Response.json({ received: true });
  });
}
