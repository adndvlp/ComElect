import RastrearPedidoClient from "@/src/components/orders/RastrearPedidoClient";
import { getStoreSettings } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

export async function generateMetadata() {
  const store = await getStoreSettings();
  return { title: language(store.locale)("Rastrear pedido", "Track order") };
}

export default async function TrackingPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  return <RastrearPedidoClient initialOrder={typeof order === "string" ? order.slice(0, 80) : ""} />;
}
