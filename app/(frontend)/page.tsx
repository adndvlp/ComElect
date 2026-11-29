import { getPayload } from "payload";
import config from "@payload-config";
import Hero from "@/src/components/Hero";
import ProductShowcase from "@/src/components/ProductShowcaseClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "MR.V - Jerseys de Fútbol Premium",
  description:
    "La mejor selección de jerseys de fútbol auténticos y restaurados. Calidad premium, autenticidad garantizada.",
};

export default async function Home() {
  const payload = await getPayload({ config });
  const { docs: products } = await payload.find({
    collection: "products",
    overrideAccess: false,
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
      <ProductShowcase products={products} />
    </>
  );
}
