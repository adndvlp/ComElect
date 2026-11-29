import type { NextRequest } from "next/server";
import { z } from "zod";
import { readJSON, respond } from "@/src/commerce/http";
import { commerceBuyer } from "@/src/commerce/session";
import { buyerOrder, missingOrder } from "@/src/commerce/store";

export async function POST(request: NextRequest) {
  return respond(async () => {
    const { orderNumber } = await readJSON(request, z.object({ orderNumber: z.string().trim().max(80) }));
    const { payload, buyer } = await commerceBuyer(request);
    if (!buyer) throw missingOrder();
    return Response.json({ success: true, order: await buyerOrder(payload, buyer, orderNumber.toUpperCase()) });
  });
}
