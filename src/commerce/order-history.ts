import type { Payload, Where } from "payload";
import type { Order } from "@/payload-types";
import type { Buyer } from "./store";

const selectedFields = {
  orderNumber: true, status: true, paymentStatus: true, currency: true, items: true, total: true,
  totalMinor: true, trackingNumber: true, createdAt: true,
} as const;

export function orderHistoryEntry(order: Pick<Order, keyof typeof selectedFields | "id">) {
  return {
    id: order.id, orderNumber: order.orderNumber, status: order.status, paymentStatus: order.paymentStatus,
    currency: order.currency ?? "MXN", total: order.total, totalMinor: order.totalMinor,
    createdAt: order.createdAt, trackingNumber: order.trackingNumber,
    items: order.items.map(({ product, quantity, titleSnapshot, skuSnapshot, price, personalization, size }) => ({
      title: titleSnapshot || (typeof product === "object" ? product?.title : null),
      sku: skuSnapshot, quantity, price: price + (personalization?.price ?? 0), size,
    })),
  };
}

export type OrderHistoryEntry = ReturnType<typeof orderHistoryEntry>;

export async function buyerHistory(payload: Payload, user: NonNullable<Buyer["user"]>, limit = 20, page = 1, filter?: Where) {
  const orders = await payload.find({
    collection: "orders", overrideAccess: false, user, where: { and: [{ customer: { equals: user.id } }, filter ?? {}] },
    sort: "-createdAt", depth: 1, limit, page, select: selectedFields,
  });
  return { orders: orders.docs.map(orderHistoryEntry), page: orders.page ?? 1, totalPages: orders.totalPages };
}

