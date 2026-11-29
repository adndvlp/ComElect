import type { NextRequest } from "next/server";
import { z } from "zod";
import { respond } from "@/src/commerce/http";
import { commerceBuyer } from "@/src/commerce/session";
import { buyerOrder, missingOrder } from "@/src/commerce/store";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return respond(async () => {
    const reference = z.uuid().safeParse((await params).id);
    const { payload, buyer } = await commerceBuyer(request);
    if (!buyer || !reference.success) throw missingOrder();
    return Response.json(await buyerOrder(payload, buyer, reference.data));
  });
}
