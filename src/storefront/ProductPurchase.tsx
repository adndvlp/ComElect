"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { formatMoney, minorToMajor } from "@/src/commerce/money";
import { useCart } from "@/src/hooks/useCart";
import { useStorefront } from "./context";
import { language } from "./i18n";
import type { StorefrontProduct } from "./server";

export default function ProductPurchase({ product }: { product: StorefrontProduct }) {
  const store = useStorefront();
  const t = language(store.locale);
  const { addItem, isLoaded } = useCart();
  const [selected, select] = useState(product.variants.find(({ available }) => available > 0)?.id ?? product.variants[0]?.id);
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [custom, setCustom] = useState("");
  const [customName, setCustomName] = useState("");
  const [customNumber, setCustomNumber] = useState("");
  const [added, setAdded] = useState(false);
  const [busy, setBusy] = useState(false);
  const variant = product.variants.find(({ id }) => id === selected);
  if (!variant) return <p>{t("No disponible", "Unavailable")}</p>;
  const personalizationType = custom === "standard" || custom === "official" ? custom : undefined;
  const extra = variant.isBase && personalizationType ? product.legacyPersonalization?.[personalizationType] ?? 0 : 0;
  const price = minorToMajor(variant.priceMinor, variant.currency);
  const label = (options: typeof variant.options) => options.map(({ name, value }) => `${name}: ${value}`).join(" · ");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!variant || !isLoaded || busy || quantity < 1 || quantity > Math.min(100, variant.available)) return;
    setBusy(true);
    try {
      await addItem({
        id: String(product.id), variantId: variant.id, title: product.title, price,
        currency: variant.currency, optionsLabel: label(variant.options),
        image: product.images[0]?.url ?? "", slug: product.slug, stock: variant.available,
        size: variant.isBase && size ? size : undefined,
        personalization: variant.isBase && product.legacyPersonalization && personalizationType
          ? { type: personalizationType, name: customName.trim(), number: customNumber.trim(), price: extra }
          : undefined,
      }, quantity);
      setAdded(true);
    } finally {
      setBusy(false);
    }
  }

  return <form className="store-form" onSubmit={submit}>
    <p className="store-price">{formatMoney(price + extra, variant.currency, store.locale)}</p>
    {product.variants.length > 1 ? <label>{t("Variante", "Variant")}
      <select value={variant.id} onChange={(event) => {
        select(Number(event.target.value)); setSize(""); setCustom(""); setQuantity(1); setAdded(false);
      }}>
        {product.variants.map((row) => <option key={row.id} value={row.id}>
          {label(row.options) || t("Base", "Base")}{row.available < 1 ? t(" (agotada)", " (out of stock)") : ""}
        </option>)}
      </select>
    </label> : variant.options.length > 0 && <p>{label(variant.options)}</p>}
    <p>SKU {variant.sku}</p>
    {variant.isBase && product.sizes.length > 0 && <label>{t("Talla", "Size")}
      <select value={size} onChange={(event) => setSize(event.target.value)} required>
        <option value="">{t("Elige una talla", "Choose a size")}</option>
        {product.sizes.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>}
    {variant.isBase && product.legacyPersonalization && <>
      <label>{t("Personalización", "Personalization")}
        <select value={custom} onChange={(event) => setCustom(event.target.value)}>
          <option value="">{t("Sin personalizar", "None")}</option>
          <option value="standard">{t("Estándar", "Standard")}</option>
          <option value="official">{t("Oficial", "Official")}</option>
        </select>
      </label>
      {personalizationType && <>
        <label>{t("Nombre", "Name")}
          <input value={customName} maxLength={40} onChange={(event) => setCustomName(event.target.value)} required />
        </label>
        <label>{t("Número", "Number")}
          <input value={customNumber} inputMode="numeric" maxLength={3} pattern="[0-9]{1,3}"
            onChange={(event) => setCustomNumber(event.target.value)} required />
        </label>
      </>}
    </>}
    {variant.available > 0 && <label>{t("Cantidad", "Quantity")}
      <input type="number" min={1} max={Math.min(100, variant.available)} value={quantity}
        onChange={(event) => setQuantity(Number(event.target.value))} required />
    </label>}
    <button className="store-button" disabled={!isLoaded || busy || variant.available < 1}>
      {variant.available < 1 ? t("Agotado", "Out of stock") : t("Agregar al carrito", "Add to cart")}
    </button>
    {added && <Link href="/carrito" role="status">{t("Agregado. Ver carrito", "Added. View cart")}</Link>}
  </form>;
}
