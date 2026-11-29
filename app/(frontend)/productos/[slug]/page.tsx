import { cache } from "react";
import { notFound } from "next/navigation";
import { RichText } from "@payloadcms/richtext-lexical/react";
import { getStoreSettings, storefrontProducts } from "@/src/storefront/server";
import ProductPurchase from "@/src/storefront/ProductPurchase";
import { language } from "@/src/storefront/i18n";

const getProduct = cache(async (slug: string) => (await storefrontProducts({ slug: { equals: slug } }, 1, 1)).items[0]);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const product = await getProduct((await params).slug);
  return product ? {
    title: product.seo.title || product.title,
    description: product.seo.description ?? undefined,
    openGraph: product.images.length ? { images: [product.images[0].url] } : undefined,
  } : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const [store, product] = await Promise.all([getStoreSettings(), params.then(({ slug }) => getProduct(slug))]);
  if (!product) notFound();
  const t = language(store.locale);
  return <article className="store-section store-product">
    {product.images.length > 0 && <div className="store-gallery">
      {product.images.map(({ url, alt }, index) => <img src={url} alt={alt} key={index} loading={index ? "lazy" : "eager"} />)}
    </div>}
    <div>
      {product.category && <p>{product.category}</p>}
      <h1>{product.title}</h1>
      <ProductPurchase product={product} />
      {product.description?.root?.children.length > 0 && <section className="store-prose">
        <h2>{t("Descripción", "Description")}</h2>
        <RichText data={product.description} />
      </section>}
    </div>
  </article>;
}
