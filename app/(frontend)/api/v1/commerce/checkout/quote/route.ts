import type { NextRequest } from "next/server";
import { readJSON, respond } from "@/src/commerce/http";
import { quoteInput } from "@/src/commerce/inputs";
import { commerceBuyer, withCheckoutSession } from "@/src/commerce/session";
import { missingOrder, saveQuote } from "@/src/commerce/store";

export async function POST(request: NextRequest) {
  return respond(async () => {
    const { items } = await readJSON(request, quoteInput);
    const { payload, buyer, newSession } = await commerceBuyer(request, true);
    if (!buyer) throw missingOrder();
    return withCheckoutSession(await saveQuote(payload, buyer, items), newSession);
  });
}
