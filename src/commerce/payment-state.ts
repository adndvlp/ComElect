import type { Order } from "@/payload-types";
import { CommerceError } from "./http";

export type Reservation = "held" | "consumed" | "released";
export type PaymentSnapshot = {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  received: number;
  state: "pending" | "processing" | "succeeded" | "failed" | "canceled";
};

export function validatePayment(payment: PaymentSnapshot, expected: {
  id: string | null; reference: string; amount: number; currency: string;
}) {
  if ((expected.id && expected.id !== payment.id) || expected.reference !== payment.reference
    || expected.amount !== payment.amount || expected.currency.toLowerCase() !== payment.currency
    || (payment.state === "succeeded" && payment.received !== expected.amount)) {
    throw new CommerceError(400, "payment_mismatch", "El pago no coincide con el pedido.");
  }
}

export function paymentTransition(
  previous: Order["paymentStatus"], reservation: Reservation, state: PaymentSnapshot["state"],
): { payment: Order["paymentStatus"]; reservation: Reservation } | null {
  if (["paid", "partially_refunded", "refunded"].includes(previous)) return null;
  if (state === "succeeded") {
    return { payment: "paid", reservation: reservation === "held" ? "consumed" : reservation };
  }
  if (previous === "canceled" || state === "pending" || previous === state) return null;
  if (state === "canceled") return { payment: "canceled", reservation: "released" };
  return { payment: state, reservation };
}
