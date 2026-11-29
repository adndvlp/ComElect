import Link from "next/link";
import { CatalogGrid } from "@/src/storefront/CatalogGrid";
import { getStoreSettings, storefrontPayload, storefrontProducts } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";
import type { Where } from "payload";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { locale } = await getStoreSettings();
  return { title: language(locale)("Catálogo", "Catalog") };
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [params, store, payload] = await Promise.all([searchParams, getStoreSettings(), storefrontPayload()]);
  const t = language(store.locale);
  const search = typeof params.search === "string" ? params.search.trim().slice(0, 80) : "";
  const category = Number(params.category);
  const rawPage = Number(params.page);
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? Math.min(rawPage, 1000) : 1;
  const filter: Where = {};
  if (search) filter.title = { contains: search };
  if (Number.isInteger(category) && category > 0) filter.category = { equals: category };
  const [products, categories] = await Promise.all([
    storefrontProducts(filter, page),
    payload.find({ collection: "categories", overrideAccess: false, depth: 0, limit: 100, sort: "name" }),
  ]);
  const pageLink = (number: number) => `/productos?${new URLSearchParams({
    page: String(number), ...(search ? { search } : {}), ...(filter.category ? { category: String(category) } : {}),
  })}`;

  return <section className="store-section">
    <h1>{t("Catálogo", "Catalog")}</h1>
    <form className="store-filters">
      <label>{t("Buscar productos", "Search products")}<input type="search" name="search" defaultValue={search} maxLength={80} /></label>
      <label>{t("Categoría", "Category")}
        <select name="category" defaultValue={filter.category ? category : ""}>
          <option value="">{t("Todas", "All")}</option>
          {categories.docs.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        </select>
      </label>
      <button className="store-button">{t("Aplicar", "Apply")}</button>
    </form>
    <CatalogGrid products={products.items} store={store} />
    {products.totalPages > 1 && <nav className="store-pager" aria-label={t("Paginación", "Pagination")}>
      {page > 1 && <Link href={pageLink(page - 1)}>{t("Anterior", "Previous")}</Link>}
      {page < products.totalPages && <Link href={pageLink(page + 1)}>{t("Siguiente", "Next")}</Link>}
    </nav>}
  </section>;
}
