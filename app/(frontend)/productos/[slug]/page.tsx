import { notFound } from "next/navigation";
import { getPayload } from "payload";
import config from "@payload-config";
import ProductDetail from "@/src/components/products/ProductDetail";
import type { Product } from "@/payload-types";

interface ProductPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  const payload = await getPayload({ config });

  const products = await payload.find({
    collection: "products",
    limit: 1000,
  });

  return products.docs.map((product) => ({
    slug: product.slug,
  }));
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
