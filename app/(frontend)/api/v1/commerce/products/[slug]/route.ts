import { CommerceError, respond } from "@/src/commerce/http";
import { storefrontProducts } from "@/src/storefront/server";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  return respond(async () => {
    const { slug } = await params;
    if (slug.length > 160) throw new CommerceError(404, "product_unavailable", "Producto no encontrado.");
    const [item] = (await storefrontProducts({ slug: { equals: slug } }, 1, 1)).items;
    if (!item) throw new CommerceError(404, "product_unavailable", "Producto no encontrado.");
    return Response.json(item);
  });
}

