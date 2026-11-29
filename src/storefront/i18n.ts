import type { Locale } from "./settings";

export const language = (locale: Locale) => (spanish: string, english: string) => locale === "en-US" ? english : spanish;

const states: Record<string, [string, string]> = {
  pending: ["Pendiente", "Pending"], paid: ["Pagado", "Paid"], completed: ["Histórico, pago sin verificar", "Legacy, payment unverified"],
  processing: ["En proceso", "Processing"], failed: ["Rechazado", "Declined"], canceled: ["Cancelado", "Canceled"],
  cancelled: ["Cancelado", "Canceled"], refunded: ["Reembolsado", "Refunded"], partially_refunded: ["Reembolso parcial", "Partially refunded"],
  shipped: ["Enviado", "Shipped"], delivered: ["Entregado", "Delivered"],
};

export function stateLabel(status: string, locale: Locale) {
  const labels = states[status];
  return labels ? language(locale)(...labels) : status;
}

