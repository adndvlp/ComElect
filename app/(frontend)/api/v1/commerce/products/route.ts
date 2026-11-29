import type { NextRequest } from "next/server";
import type { Where } from "payload";
import { z } from "zod";
import { respond } from "@/src/commerce/http";
import { storefrontProducts } from "@/src/storefront/server";

const paging = z.object({
  search: z.string().trim().max(80).default(""),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(24),
  category: z.coerce.number().int().positive().optional(),
});

export async function GET(request: NextRequest) {
  return respond(async () => {
    const input = paging.parse(Object.fromEntries(request.nextUrl.searchParams));
    const where: Where = {};
    if (input.search) where.title = { contains: input.search };
    if (input.category) where.category = { equals: input.category };
    return Response.json(await storefrontProducts(where, input.page, input.limit));
  });
}

