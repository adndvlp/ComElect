import type { NextRequest } from "next/server";
import { z } from "zod";
import { CommerceError, respond } from "@/src/commerce/http";
import { storefrontPayload } from "@/src/storefront/server";

const resources = {
  products: {
    title: true, slug: true, description: true, price: true, compareAtPrice: true,
    category: true, images: true, stock: true, sizes: true, isActive: true, isFeatured: true,
    allowsPersonalization: true, personalizationOfficialPrice: true, personalizationStandardPrice: true,
  },
  "product-variants": {
    product: true, sku: true, priceMinor: true, currency: true, stock: true,
    options: true, isBase: true, isActive: true,
  },
  categories: { name: true, slug: true, description: true, image: true },
  orders: {
    orderNumber: true, customer: true, status: true, paymentStatus: true, currency: true,
    subtotal: true, shipping: true, tax: true, total: true, totalMinor: true, priceSnapshot: true,
    requiresPaymentReview: true, trackingNumber: true, createdAt: true, items: true,
  },
} as const;

const pagination = z.object({
  after: z.coerce.number().int().min(0).max(2147483647).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

export async function GET(request: NextRequest, { params }: { params: Promise<{ resource: string }> }) {
  return respond(async () => {
    const payload = await storefrontPayload();
    const { user } = await payload.auth({ headers: request.headers });
    if (!user) throw new CommerceError(401, "authentication_required", "Inicia sesión para exportar.");
    if (user.role !== "admin") throw new CommerceError(403, "export_forbidden", "Solo el administrador puede exportar.");
    const { resource } = await params;
    if (!Object.hasOwn(resources, resource)) {
      throw new CommerceError(404, "export_not_found", "No existe esa exportación.");
    }
    const collection = resource as keyof typeof resources;
    const { after, limit } = pagination.parse(Object.fromEntries(request.nextUrl.searchParams));
    const { docs, hasNextPage } = await payload.find({
      collection, select: resources[collection], user, overrideAccess: false,
      depth: 0, limit, sort: "id", where: { id: { greater_than: after } },
    });
    return Response.json({
      version: 1, resource: collection, items: docs, next: hasNextPage ? docs.at(-1)?.id ?? null : null,
    });
  });
}
