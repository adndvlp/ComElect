import CuentaClient from "@/src/components/account/CuentaClient";
import { getStoreSettings } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

export async function generateMetadata() {
  const { locale } = await getStoreSettings();
  return { title: language(locale)("Mi cuenta", "My account") };
}

export default function AccountPage() {
  return <CuentaClient />;
}
