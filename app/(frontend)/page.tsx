import { getPayload } from "payload";
import config from "@payload-config";
import Hero from "@/src/components/Hero";
import ProductShowcaseClient from "@/src/components/ProductShowcaseClient";

export default async function Home() {
  const payload = await getPayload({ config });
  const { docs: products } = await payload.find({
    collection: "products",
    where: {
      and: [
        { isActive: { equals: true } },
        { isFeatured: { equals: true } },
      ],
    },
    limit: 6,
    sort: "sortOrder",
    depth: 1,
  });

  return (
    <>
      <Hero />
      <ProductShowcaseClient products={products} />
    </>
  );
}
