import { notFound } from "next/navigation";
import { getPayload } from "payload";
import config from "@payload-config";
import ProductDetail from "@/src/components/products/ProductDetail";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "products",
    overrideAccess: false,
    where: { slug: { equals: slug } },
    limit: 1,
  });

  if (!docs[0]) return { title: "Producto no encontrado" };

  const p = docs[0];
  const imageUrl =
    p.images?.[0]?.image &&
    typeof p.images[0].image === "object" &&
    "url" in p.images[0].image
      ? (p.images[0].image as unknown as { url: string }).url
      : undefined;

  return {
    title: `${p.title} | MR.V Jerseys`,
    description:
      p.seo?.description ||
      `Compra ${p.title} en MR.V - Jerseys de futbol premium`,
    openGraph: imageUrl
      ? { images: [{ url: imageUrl }] }
      : undefined,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "products",
    overrideAccess: false,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
  });

  if (!docs[0]) notFound();

  return <ProductDetail product={docs[0]} />;
}
