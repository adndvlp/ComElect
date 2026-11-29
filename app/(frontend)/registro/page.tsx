import LoginClient from "@/src/components/auth/LoginClient";
import { getStoreSettings } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

export async function generateMetadata() {
  const { locale } = await getStoreSettings();
  return { title: language(locale)("Crear cuenta", "Create account") };
}

export default function RegisterPage() {
  return <LoginClient register />;
}
