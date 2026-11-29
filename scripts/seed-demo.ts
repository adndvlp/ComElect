import { getPayload } from "payload";
import type { Product } from "@/payload-types";

const demo = [
  {
    slug: "demo-cuaderno-marea", title: "Cuaderno Marea", price: 249,
    description: "Cuaderno de 96 hojas con cubierta mate para notas y bocetos.",
    variants: [
      { sku: "DEMO-MAREA-PINO", priceMinor: 24900, option: { name: "Color", value: "Pino" } },
      { sku: "DEMO-MAREA-ARCILLA", priceMinor: 27900, option: { name: "Color", value: "Arcilla" } },
    ],
  },
  {
    slug: "demo-taza-bruma", title: "Taza Bruma", price: 319,
    description: "Taza de cerámica de perfil redondo con capacidad de 300 ml.",
    variants: [
      { sku: "DEMO-BRUMA-ARENA", priceMinor: 31900, option: { name: "Acabado", value: "Arena" } },
      { sku: "DEMO-BRUMA-NUBE", priceMinor: 32900, option: { name: "Acabado", value: "Nube" } },
    ],
  },
];

function description(text: string): Product["description"] {
  return { root: {
    type: "root", version: 1, direction: null, format: "", indent: 0,
    children: [{
      type: "paragraph", version: 1, direction: null, format: "", indent: 0,
      children: [{ type: "text", version: 1, text, detail: 0, format: 0, mode: "normal", style: "" }],
    }],
  } };
}

async function main() {
  if (process.env.COMELECT_DEMO_SEED !== "1") throw new Error("Set COMELECT_DEMO_SEED=1 to install the demo catalog.");
  const { default: config } = await import("../payload.config");
  const payload = await getPayload({ config });
  try {
    const settings = await payload.findGlobal({ slug: "site-settings", depth: 0 });
    if ((settings.region?.currency ?? "MXN") !== "MXN") throw new Error("The demo catalog is priced in MXN.");
    const categorySlug = "demo-casa-y-escritorio";
    const { docs: [existingCategory] } = await payload.find({
      collection: "categories", depth: 0, limit: 1, where: { slug: { equals: categorySlug } },
    });
    const category = existingCategory ?? await payload.create({
      collection: "categories", data: { slug: categorySlug, name: "Casa y escritorio" }, depth: 0,
    });
    for (const item of demo) {
      const { docs: [existing] } = await payload.find({
        collection: "products", depth: 0, limit: 1, where: { slug: { equals: item.slug } },
      });
      const product = existing ?? await payload.create({
        collection: "products", depth: 0, data: {
          title: item.title, slug: item.slug, price: item.price, stock: 0, description: description(item.description),
          isFeatured: true, category: category.id,
        },
      });
      for (const variant of item.variants) {
        const { docs: [entry] } = await payload.find({
          collection: "product-variants", depth: 0, limit: 1, where: { sku: { equals: variant.sku } },
        });
        if (entry && entry.product !== product.id) throw new Error("A demo SKU already belongs to another product.");
        if (!entry) await payload.create({
          collection: "product-variants", depth: 0, data: {
            product: product.id, sku: variant.sku, priceMinor: variant.priceMinor, currency: "MXN", stock: 12,
            options: [variant.option],
          },
        });
      }
      if (!existing) await payload.update({
        collection: "product-variants", where: { product: { equals: product.id }, isBase: { equals: true } },
        data: { isActive: false }, depth: 0,
      });
    }
    console.log("ComElect demo catalog ready.");
  } finally {
    await payload.destroy();
  }
}

main().then(
  () => process.exit(0),
  () => {
    console.error("Could not install the demo catalog. Verify the database, base currency and demo seed flag.");
    process.exit(1);
  },
);
