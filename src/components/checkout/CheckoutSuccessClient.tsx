"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type CartItem, useCart } from "@/src/hooks/useCart";
import styles from "./CheckoutSuccessClient.module.css";

type OrderStatus = {
  orderNumber: string;
  paymentStatus: string;
  requiresPaymentReview: boolean;
};

const confirmed = new Set(["paid", "partially_refunded", "refunded"]);
const final = new Set([...confirmed, "canceled"]);

export default function CheckoutSuccessClient() {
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

  const heading = !reference || error ? "No pudimos consultar el pedido"
    : order?.paymentStatus === "refunded" ? "Pago reembolsado"
    : order?.paymentStatus === "partially_refunded" ? "Pago con reembolso parcial"
    : order?.paymentStatus === "paid" ? "Pago confirmado"
    : order?.paymentStatus === "canceled" ? "Pago cancelado"
    : order?.paymentStatus === "failed" ? "Pago rechazado"
    : "Pago por verificar";

  return <main className={styles.container}>
    <div className={styles.backgroundOrb1} /><div className={styles.backgroundOrb2} />
    <div className={styles.content}>
      <h1 className={styles.title} aria-live="polite">{heading}</h1>
      {order && <div className={styles.orderInfo}>
        <span className={styles.orderLabel}>Número de pedido</span>
        <span className={styles.orderNumber}>{order.orderNumber}</span>
      </div>}
      {order && !final.has(order.paymentStatus) && order.paymentStatus !== "failed"
        && <p className={styles.message}>Puedes consultar de nuevo desde este navegador.</p>}
      <div className={styles.buttons}>
        {order?.paymentStatus === "canceled" && <Link href="/checkout" className={styles.primaryButton}>Volver al pago</Link>}
        <Link href="/productos" className={styles.secondaryButton}>Ver productos</Link>
      </div>
    </div>
  </main>;
}
