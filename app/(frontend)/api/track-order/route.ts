import type { NextRequest } from "next/server";
import { z } from "zod";
import { CommerceError, readJSON, respond } from "@/src/commerce/http";
import { commerceBuyer } from "@/src/commerce/session";
import { buyerOrder, missingOrder } from "@/src/commerce/store";
import { buyerHistory } from "@/src/commerce/order-history";

export async function POST(request: NextRequest) {
  return respond(async () => {
    const { orderNumber } = await readJSON(request, z.object({ orderNumber: z.string().trim().min(1).max(80).toUpperCase() }));
    const { payload, buyer } = await commerceBuyer(request);
    if (!buyer) throw missingOrder();
    try {
      return Response.json({ success: true, order: await buyerOrder(payload, buyer, orderNumber) });
    } catch (error) {
      if (!buyer.user || !(error instanceof CommerceError) || error.status !== 404) throw error;
      const { orders: [order] } = await buyerHistory(payload, buyer.user, 1, 1, { orderNumber: { equals: orderNumber } });
      if (!order) throw missingOrder();
      return Response.json({ success: true, order });
    }
  });
}
