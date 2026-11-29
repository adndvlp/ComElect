import type { NextRequest } from "next/server";
import { z } from "zod";
import { openPayment } from "@/src/commerce/checkout";
import { readJSON, respond } from "@/src/commerce/http";
import { checkoutInput } from "@/src/commerce/inputs";
import { commerceBuyer } from "@/src/commerce/session";
import { missingOrder, reserveCheckout } from "@/src/commerce/store";
import { stripeProvider } from "@/src/commerce/stripe";
import { mailSettings } from "@/src/commerce/mail";
import { CommerceError } from "@/src/commerce/http";

export async function POST(request: NextRequest) {
  return respond(async () => {
    const retryKey = z.uuid().parse(request.headers.get("idempotency-key"));
    const input = await readJSON(request, checkoutInput);
    const { payload, buyer } = await commerceBuyer(request);
    if (!buyer) throw missingOrder();
    const provider = stripeProvider();
    if (!buyer.user && !mailSettings()) {
      throw new CommerceError(503, "guest_checkout_unavailable", "Inicia sesión para comprar en esta tienda.");
    }
    const order = await reserveCheckout(payload, buyer, input, retryKey);
    return Response.json(await openPayment(payload, provider, order));
  });
}
