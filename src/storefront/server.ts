import { cache } from "react";
import { sql } from "@payloadcms/db-postgres";
import { getPayload, type Where } from "payload";
import config from "@/payload.config";
import type { Product } from "@/payload-types";
import { publicStoreSettings } from "./settings";
import type { Currency } from "@/src/commerce/money";
import type { VariantOption } from "@/src/commerce/variant-options";

export const storefrontPayload = cache(async () => getPayload({ config }));

export const getStoreSettings = cache(async () => {
  const payload = await storefrontPayload();
  const settings = await payload.findGlobal({ slug: "site-settings", depth: 1, overrideAccess: false });
  return publicStoreSettings(settings);
});

export type PublicVariant = {
  id: number; sku: string; priceMinor: number; available: number;
  currency: Currency; isBase: boolean; options: VariantOption[];
};

export async function storefrontProducts(where: Where, page = 1, limit = 24) {
  const [payload, store] = await Promise.all([storefrontPayload(), getStoreSettings()]);
  const products = await payload.find({
    collection: "products", overrideAccess: false, depth: 1, page, limit, sort: ["sortOrder", "title"],
    where: { and: [{ isActive: { equals: true } }, where] },
  });
  const ids = products.docs.map(({ id }) => sql`${id}`);
  const variants = ids.length ? (await payload.db.drizzle.execute<PublicVariant & { productId: number }>(sql`
    SELECT v.id, v.sku, v.currency, v.price_minor::int AS "priceMinor", v.is_base AS "isBase", p.id AS "productId",
      floor(CASE WHEN v.is_base THEN p.stock - p.commerce_reserved ELSE v.stock - v.reserved END)::int AS available,
      coalesce((SELECT jsonb_agg(jsonb_build_object('name', a.name, 'value', a.value) ORDER BY a._order)
        FROM product_variants_options a WHERE a._parent_id = v.id), '[]') AS options
    FROM product_variants v JOIN products p ON p.id = v.product_id
    WHERE p.id IN (${sql.join(ids, sql`, `)}) AND p.is_active IS TRUE AND v.is_active IS TRUE AND v.currency = ${store.currency}
    ORDER BY v.is_base, v.price_minor, v.id
  `)).rows : [];
  return {
    items: products.docs.map((product) => ({
      id: product.id, slug: product.slug, title: product.title,
      description: product.description,
      images: product.images?.flatMap(({ image }) => typeof image === "object" && image?.url
        ? [{ url: image.url, alt: image.alt }] : []) ?? [],
      category: typeof product.category === "object" ? product.category?.name : undefined,
      sizes: product.sizes?.map(({ size }) => size) ?? [],
      legacyPersonalization: product.allowsPersonalization && store.currency === "MXN" ? {
        standard: product.personalizationStandardPrice ?? 0, official: product.personalizationOfficialPrice ?? 0,
      } : undefined,
      seo: publicProductSEO(product),
      variants: variants.filter((variant) => variant.productId === product.id)
        .map(({ productId: _, ...variant }) => variant),
    })),
    page: products.page ?? 1,
    totalPages: products.totalPages,
  };
}

function publicProductSEO(product: Product) {
  return { title: product.seo?.title, description: product.seo?.description };
}

export type StorefrontProduct = Awaited<ReturnType<typeof storefrontProducts>>["items"][number];

