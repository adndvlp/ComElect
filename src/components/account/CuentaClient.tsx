"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/src/hooks/useAuth";
import { formatMoney } from "@/src/commerce/money";
import type { OrderHistoryEntry } from "@/src/commerce/order-history";
import { useStorefront } from "@/src/storefront/context";
import { language, stateLabel } from "@/src/storefront/i18n";

export default function CuentaClient() {
  const { locale } = useStorefront();
  const t = language(locale);
  const { user, loading, logout } = useAuth();
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<{ orders: OrderHistoryEntry[]; totalPages: number }>();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    void fetch(`/api/users/orders?page=${page}`, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (controller.signal.aborted) return;
      setHistory(data);
      setError(false);
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [user, page]);

  return <section className="store-section store-prose">
    <h1>{t("Mi cuenta", "My account")}</h1>
    {loading ? <p>{t("Cargando…", "Loading…")}</p> : !user
      ? <Link href="/login" className="store-button">{t("Iniciar sesión", "Sign in")}</Link>
      : <>
        <p>{user.firstName} {user.lastName}</p>
        <button className="store-button" onClick={logout}>{t("Cerrar sesión", "Sign out")}</button>
        <h2>{t("Mis pedidos", "My orders")}</h2>
        {error ? <p role="alert">{t("No pudimos cargar tus pedidos.", "We couldn't load your orders.")}</p>
          : !history ? <p>{t("Cargando…", "Loading…")}</p>
          : history.orders.length === 0 ? <p>{t("Todavía no tienes pedidos.", "You have no orders yet.")}</p>
          : <ul className="store-form">
            {history.orders.map((order) => <li key={order.id} className="store-panel">
              <h3>{order.orderNumber}</h3>
              <p>{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(order.createdAt))}</p>
              <ul>
                {order.items.map((line, index) => <li key={index}>{line.quantity} × {line.title ?? t("Producto archivado", "Archived product")}</li>)}
              </ul>
              <p>{stateLabel(order.status, locale)} · {stateLabel(order.paymentStatus, locale)}</p>
              <strong>{formatMoney(order.total, order.currency, locale)}</strong>
              <Link href={`/rastrear-pedido?order=${encodeURIComponent(order.orderNumber)}`}>
                {t("Rastrear pedido", "Track order")}
              </Link>
            </li>)}
          </ul>}
        {history && history.totalPages > 1 && <div className="store-pager">
          {page > 1 && <button className="store-button" onClick={() => { setPage(page - 1); setHistory(undefined); }}>{t("Anterior", "Previous")}</button>}
          {page < history.totalPages && <button className="store-button" onClick={() => { setPage(page + 1); setHistory(undefined); }}>{t("Siguiente", "Next")}</button>}
        </div>}
      </>}
  </section>;
}
