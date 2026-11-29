import type { NextRequest } from "next/server";
import { CommerceError, respond } from "@/src/commerce/http";
import { commerceBuyer } from "@/src/commerce/session";
import { buyerHistory } from "@/src/commerce/order-history";

export async function GET(request: NextRequest) {
  return respond(async () => {
    const { payload, buyer } = await commerceBuyer(request);
    const user = buyer?.user;
    if (!user) throw new CommerceError(401, "unauthenticated", "Inicia sesión.");
    const page = Number(request.nextUrl.searchParams.get("page") ?? 1);
    if (!Number.isInteger(page) || page < 1 || page > 1000) throw new CommerceError(400, "invalid_page", "Página inválida.");
    return Response.json({ success: true, ...await buyerHistory(payload, user, 20, page) });
  });
}
