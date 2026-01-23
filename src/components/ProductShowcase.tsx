import { getPayload } from "payload";
import config from "@payload-config";
import ProductShowcaseClient from "./ProductShowcaseClient";
import type { Product } from "@/payload-types";

export default async function ProductShowcase() {
  const payload = await getPayload({ config });

  const products = await payload.find({
    collection: "products",
    where: {
      isActive: {
        equals: true,
      },
      isFeatured: {
        equals: true,
      },
    },
    limit: 6,
    sort: "sortOrder", // Los productos con sortOrder menor aparecen primero
  });

  return <ProductShowcaseClient products={products.docs as Product[]} />;
}
