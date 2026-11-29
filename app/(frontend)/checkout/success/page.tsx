import { Suspense } from "react";
import CheckoutSuccessClient from "@/src/components/checkout/CheckoutSuccessClient";
import { getStoreSettings } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

export async function generateMetadata() {
  const { locale } = await getStoreSettings();
  return { title: language(locale)("Estado del pedido", "Order status") };
}

export default async function CheckoutSuccessPage() {
  const { locale } = await getStoreSettings();
  return <Suspense fallback={<p>{language(locale)("Cargando…", "Loading…")}</p>}>
    <CheckoutSuccessClient />
  </Suspense>;
}
