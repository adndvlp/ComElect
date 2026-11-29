import Link from "next/link";
import { formatMoney, minorToMajor } from "@/src/commerce/money";
import { language } from "./i18n";
import type { StorefrontProduct } from "./server";
import type { StoreSettings } from "./settings";

export function CatalogGrid({ products, store }: { products: StorefrontProduct[]; store: StoreSettings }) {
  const t = language(store.locale);
  if (!products.length) return <p>{t("No encontramos productos.", "No products found.")}</p>;
  return <ul className="store-grid">
    {products.map((product) => {
      const first = product.images[0];
      const amount = Math.min(...product.variants.map(({ priceMinor }) => priceMinor));
      return <li key={product.id}>
        <Link className="store-card" href={`/productos/${product.slug}`}>
          {first && <img src={first.url} alt={first.alt} loading="lazy" />}
          {product.category && <span>{product.category}</span>}
          <h2>{product.title}</h2>
          <span>{Number.isFinite(amount)
            ? formatMoney(minorToMajor(amount, store.currency), store.currency, store.locale)
            : t("No disponible", "Unavailable")}</span>
        </Link>
      </li>;
    })}
  </ul>;
}

