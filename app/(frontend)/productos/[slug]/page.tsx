import { notFound } from "next/navigation";
import { getPayload } from "payload";
import config from "@payload-config";
import ProductDetail from "@/src/components/products/ProductDetail";
import type { Product } from "@/payload-types";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const payload = await getPayload({ config });

  const result = await payload.find({
    collection: "products",
    where: {
      slug: {
        equals: slug,
      },
    },
    limit: 1,
  });

  const product = result.docs[0];

  if (!product) {
    notFound();
  }

  return <ProductDetail product={product as Product} />;
}
