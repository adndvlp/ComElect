"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type CartItem, useCart } from "@/src/hooks/useCart";
import { useStorefront } from "@/src/storefront/context";
import { language } from "@/src/storefront/i18n";
import styles from "./CheckoutSuccessClient.module.css";

type OrderStatus = {
  orderNumber: string;
  paymentStatus: string;
  requiresPaymentReview: boolean;
};

const confirmed = new Set(["paid", "partially_refunded", "refunded"]);
const final = new Set([...confirmed, "canceled"]);

export default function CheckoutSuccessClient() {
  const t = language(useStorefront().locale);
  const reference = useSearchParams().get("order");
  const [order, setOrder] = useState<OrderStatus>();
  const [error, setError] = useState(false);
  const { isLoaded, removePurchased } = useCart();

  useEffect(() => {
    if (!reference) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("payment_intent_client_secret") || url.searchParams.has("payment_intent")) {
      window.history.replaceState(null, "", `/checkout/success?order=${encodeURIComponent(reference)}`);
    }
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let interval = 2500;
    async function check() {
      try {
        const response = await fetch(`/api/v1/commerce/orders/${encodeURIComponent(reference!)}`, {
          signal: controller.signal, cache: "no-store",
        });
        if (response.status === 404) {
          setError(true);
          return;
        }
        if (!response.ok) throw new Error("Could not read status");
        const status: OrderStatus = await response.json();
        if (controller.signal.aborted) return;
        setOrder(status);
        setError(false);
        if (final.has(status.paymentStatus)) return;
      } catch {
        if (controller.signal.aborted) return;
        setError(true);
      }
      timer = setTimeout(check, interval);
      interval = Math.min(interval + 1500, 15_000);
    }
    void check();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [reference]);

  useEffect(() => {
    if (!reference || !isLoaded || !order || !confirmed.has(order.paymentStatus)) return;
    const key = `comelect:purchase:${reference}`;
    const savedCart = sessionStorage.getItem(key);
    if (!savedCart) return;
    const purchased: CartItem[] = JSON.parse(savedCart);
    void removePurchased(reference, purchased).then(() => sessionStorage.removeItem(key)).catch(() => {});
  }, [reference, order, isLoaded, removePurchased]);

  const heading = !reference || error ? t("No pudimos consultar el pedido", "We couldn't look up the order")
    : order?.paymentStatus === "refunded" ? t("Pago reembolsado", "Payment refunded")
    : order?.paymentStatus === "partially_refunded" ? t("Pago con reembolso parcial", "Payment partially refunded")
    : order?.paymentStatus === "paid" ? t("Pago confirmado", "Payment confirmed")
    : order?.paymentStatus === "canceled" ? t("Pago cancelado", "Payment canceled")
    : order?.paymentStatus === "failed" ? t("Pago rechazado", "Payment declined")
    : t("Pago por verificar", "Payment verification pending");

  return <section className={styles.container}>
    <div className={styles.backgroundOrb1} /><div className={styles.backgroundOrb2} />
    <div className={styles.content}>
      <h1 className={styles.title} aria-live="polite">{heading}</h1>
      {order && <div className={styles.orderInfo}>
        <span className={styles.orderLabel}>{t("Número de pedido", "Order number")}</span>
        <span className={styles.orderNumber}>{order.orderNumber}</span>
      </div>}
      {order && !final.has(order.paymentStatus) && order.paymentStatus !== "failed"
        && <p className={styles.message}>{t("Puedes consultar de nuevo desde este navegador.", "You can check the status again from this browser.")}</p>}
      <div className={styles.buttons}>
        {order?.paymentStatus === "canceled" && <Link href="/checkout" className={styles.primaryButton}>{t("Volver al pago", "Return to checkout")}</Link>}
        <Link href="/productos" className={styles.secondaryButton}>{t("Ver productos", "Browse products")}</Link>
      </div>
    </div>
  </section>;
}
