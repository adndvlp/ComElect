import type { NextRequest } from "next/server";
import { CommerceError, respond } from "@/src/commerce/http";
import { commerceBuyer } from "@/src/commerce/session";

export async function GET(request: NextRequest) {
  return respond(async () => {
    const { payload, buyer } = await commerceBuyer(request);
    const user = buyer?.user;
    if (!user) throw new CommerceError(401, "unauthenticated", "Inicia sesión.");
    const orders = await payload.find({
      collection: "orders", overrideAccess: false, user, where: { customer: { equals: user.id } },
      depth: 1, sort: "-createdAt",
      select: { orderNumber: true, items: true, total: true, paymentStatus: true, status: true, trackingNumber: true, createdAt: true },
    });
    return Response.json({ success: true, orders: orders.docs });
  });
}
