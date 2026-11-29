import type { NextRequest } from "next/server";
import { z } from "zod";
import { cartInput, updateBuyerCart } from "@/src/commerce/cart";
import { CommerceError, readJSON, respond } from "@/src/commerce/http";
import { commerceBuyer } from "@/src/commerce/session";
import { buyerOrder } from "@/src/commerce/store";

export async function POST(request: NextRequest) {
  return respond(async () => {
    const { payload, buyer } = await commerceBuyer(request);
    if (!buyer?.user) throw new CommerceError(401, "unauthenticated", "Inicia sesión.");
    const { reference, items } = await readJSON(request, cartInput.extend({ reference: z.uuid() }));
    const order = await buyerOrder(payload, buyer, reference);
    if (!["paid", "partially_refunded", "refunded"].includes(order.paymentStatus)) {
      throw new CommerceError(409, "payment_pending", "Estamos verificando el pago.");
    }
    await updateBuyerCart(payload, buyer.user.id, items, true);
    return Response.json({ success: true });
  });
}
