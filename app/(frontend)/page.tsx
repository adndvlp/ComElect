import Link from "next/link";
import { CatalogGrid } from "@/src/storefront/CatalogGrid";
import { getStoreSettings, storefrontProducts } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

export const dynamic = "force-dynamic";

export default async function Home() {
  const store = await getStoreSettings();
  const t = language(store.locale);
  const featured = await storefrontProducts({ isFeatured: { equals: true } }, 1, 6);
  return <>
    <section className="store-hero">
      <h1>{store.name}</h1>
      {store.seo.description && <p>{store.seo.description}</p>}
      <Link className="store-button" href="/productos">{t("Ver catálogo", "Browse catalog")}</Link>
    </section>
    {featured.items.length > 0 && <section className="store-section">
      <h2>{t("Productos destacados", "Featured products")}</h2>
      <CatalogGrid products={featured.items} store={store} />
    </section>}
  </>;
}
