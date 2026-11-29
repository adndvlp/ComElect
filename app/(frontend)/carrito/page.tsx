import CartClient from "@/src/components/cart/CartClient";
import { getStoreSettings } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

export async function generateMetadata() {
  const { locale } = await getStoreSettings();
  return { title: language(locale)("Carrito", "Cart") };
}

export default function CartPage() {
  return <CartClient />;
}
