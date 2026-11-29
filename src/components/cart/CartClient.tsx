"use client";

import Link from "next/link";
import { cartLineIdentity, useCart } from "@/src/hooks/useCart";
import { formatMoney } from "@/src/commerce/money";
import { useStorefront } from "@/src/storefront/context";
import { language } from "@/src/storefront/i18n";

export default function CartClient() {
  const store = useStorefront();
  const t = language(store.locale);
  const { isLoaded, items, updateQuantity, removeItem, subtotal } = useCart();
  const sameCurrency = items.every((item) => (item.currency ?? "MXN") === store.currency);
  return <section className="store-section store-prose">
    <h1>{t("Carrito", "Cart")}</h1>
    {!isLoaded ? <p>{t("Cargando carrito…", "Loading cart…")}</p> : items.length === 0
      ? <p>{t("Tu carrito está vacío.", "Your cart is empty.")}</p>
      : <>
        <ul className="store-form">
          {items.map((item) => {
            const key = item.lineId ?? cartLineIdentity(item);
            return <li key={key} className="store-panel">
              <Link href={`/productos/${item.slug}`}><strong>{item.title}</strong></Link>
              {(item.optionsLabel || item.size) && <p>{item.optionsLabel || item.size}</p>}
              {item.personalization && <p>{item.personalization.name} {item.personalization.number}</p>}
              <p>{formatMoney((item.price + (item.personalization?.price ?? 0)) * item.quantity, item.currency ?? "MXN", store.locale)}</p>
              <div className="store-pager">
                <button className="store-button" disabled={item.quantity <= 1}
                  aria-label={t("Quitar una unidad", "Decrease quantity")} onClick={() => void updateQuantity(key, item.quantity - 1)}>−</button>
                <span>{item.quantity}</span>
                <button className="store-button" disabled={item.quantity >= Math.min(100, item.stock ?? 100)}
                  aria-label={t("Agregar una unidad", "Increase quantity")} onClick={() => void updateQuantity(key, item.quantity + 1)}>+</button>
                <button className="store-button" onClick={() => void removeItem(key)}>{t("Quitar", "Remove")}</button>
              </div>
            </li>;
          })}
        </ul>
        {sameCurrency
          ? <><p>{t("Subtotal", "Subtotal")}: <strong>{formatMoney(subtotal, store.currency, store.locale)}</strong></p>
            <Link className="store-button" href="/checkout">{t("Finalizar compra", "Checkout")}</Link></>
          : <p role="status">{t("Quita los artículos de otra moneda y agrégalos de nuevo desde el catálogo.", "Remove items in another currency and add them again from the catalog.")}</p>}
      </>}
    <Link href="/productos">{t("Ver catálogo", "Browse catalog")}</Link>
  </section>;
}
