import type { NextRequest } from "next/server";
import { cartInput, updateBuyerCart } from "@/src/commerce/cart";
import { CommerceError, readJSON, respond } from "@/src/commerce/http";
import { commerceBuyer } from "@/src/commerce/session";

export async function GET(request: NextRequest) {
  return respond(async () => {
    const { payload, buyer } = await commerceBuyer(request);
    if (!buyer?.user) throw new CommerceError(401, "unauthenticated", "Inicia sesión.");
    const { docs: [cart] } = await payload.find({
      collection: "cart", overrideAccess: false, user: buyer.user, depth: 2, limit: 1,
      where: { user: { equals: buyer.user.id } },
    });
    return Response.json(cart ?? { items: [] });
  });
}

export async function POST(request: NextRequest) {
  return respond(async () => {
    const { payload, buyer } = await commerceBuyer(request);
    if (!buyer?.user) throw new CommerceError(401, "unauthenticated", "Inicia sesión.");
    const { items } = await readJSON(request, cartInput);
    return Response.json(await updateBuyerCart(payload, buyer.user.id, items));
  });
}

export async function DELETE(request: NextRequest) {
  return respond(async () => {
    const { payload, buyer } = await commerceBuyer(request);
    if (!buyer?.user) throw new CommerceError(401, "unauthenticated", "Inicia sesión.");
    await updateBuyerCart(payload, buyer.user.id, []);
    return Response.json({ success: true });
  });
}
