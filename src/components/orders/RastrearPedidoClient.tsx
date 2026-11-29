"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useStorefront } from "@/src/storefront/context";
import { language, stateLabel } from "@/src/storefront/i18n";

type Tracking = { orderNumber: string; status: string; paymentStatus: string; trackingNumber?: string | null };

export default function RastrearPedidoClient({ initialOrder = "" }: { initialOrder?: string }) {
  const { locale } = useStorefront();
  const t = language(locale);
  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<Tracking>();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [tokenError, setTokenError] = useState(false);
  const trackingToken = useRef<string | null>(null);

  useEffect(() => {
    const fragment = window.location.hash.slice(1);
    const token = trackingToken.current ?? new URLSearchParams(fragment).get("token");
    if (!token) return;
    trackingToken.current = token;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    const controller = new AbortController();
    void fetch("/api/v1/commerce/orders/track", {
      method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
    }).then(async (response) => {
      if (!response.ok) throw new Error();
      setOrder(await response.json());
    }).catch(() => { if (!controller.signal.aborted) setTokenError(true); });
    return () => controller.abort();
  }, []);

  async function lookup(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setOrder(undefined);
    setBusy(true);
    try {
      const response = await fetch("/api/track-order", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber }),
      });
      if (!response.ok) throw new Error();
      setOrder((await response.json()).order);
    } catch {
      setNotice(t("No encontramos el pedido en esta sesión.", "We couldn't find the order in this session."));
    } finally {
      setBusy(false);
    }
  }

  async function resend(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch("/api/v1/commerce/orders/track/resend", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber, email }),
      });
      if (!response.ok) throw new Error();
      setNotice(t("Si los datos coinciden, recibirás un enlace por correo.", "If the details match, we'll email a link."));
    } catch {
      setNotice(t("No pudimos procesar la solicitud. Inténtalo de nuevo.", "We couldn't process the request. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return <section className="store-section store-prose">
    <h1>{t("Rastrear pedido", "Track order")}</h1>
    {tokenError && <p role="alert">{t("El enlace venció o ya no está disponible. Puedes solicitar otro.", "This link expired or is no longer available. You can request another one.")}</p>}
    {order && <div className="store-panel" aria-live="polite">
      <h2>{order.orderNumber}</h2>
      <p>{t("Pedido", "Order")}: {stateLabel(order.status, locale)}</p>
      <p>{t("Pago", "Payment")}: {stateLabel(order.paymentStatus, locale)}</p>
      {order.trackingNumber && <p>{t("Seguimiento del envío", "Shipment tracking")}: {order.trackingNumber}</p>}
    </div>}
    {!order && <form className="store-form" onSubmit={lookup}>
      <label>{t("Número de pedido", "Order number")}
        <input name="orderNumber" maxLength={80} value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} required />
      </label>
      <button className="store-button" disabled={busy}>{t("Buscar en esta sesión", "Look up in this session")}</button>
    </form>}
    <details open={tokenError || undefined}>
      <summary>{t("Solicitar un enlace por correo", "Request a tracking link")}</summary>
      <form className="store-form" onSubmit={resend}>
        <label>{t("Número de pedido", "Order number")}
          <input name="resendOrder" maxLength={80} value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} required />
        </label>
        <label>{t("Correo de la compra", "Email used for the order")}
          <input name="email" type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <button className="store-button" disabled={busy}>{t("Solicitar enlace", "Request link")}</button>
      </form>
    </details>
    {notice && <p role="status">{notice}</p>}
  </section>;
}
