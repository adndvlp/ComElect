import CheckoutClient from "@/src/components/checkout/CheckoutClient";
import { mailSettings } from "@/src/commerce/mail";
import { getStoreSettings } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";
import { paymentConfiguration } from "@/src/config/runtime";

export async function generateMetadata() {
  const { locale } = await getStoreSettings();
  return { title: language(locale)("Finalizar compra", "Checkout") };
}

export default function CheckoutPage() {
  return <CheckoutClient online={paymentConfiguration().provider === "stripe"} guests={!!mailSettings()} />;
}
