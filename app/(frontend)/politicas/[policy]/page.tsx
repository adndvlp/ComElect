import { notFound } from "next/navigation";
import { getStoreSettings } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

const labels = {
  privacy: ["Privacidad", "Privacy"], shipping: ["Envíos", "Shipping"],
  returns: ["Devoluciones", "Returns"], terms: ["Términos", "Terms"],
} as const;

export default async function PolicyPage({ params }: { params: Promise<{ policy: string }> }) {
  const { policy } = await params;
  if (!Object.hasOwn(labels, policy)) notFound();
  const key = policy as keyof typeof labels;
  const store = await getStoreSettings();
  if (!store.policies[key]) notFound();
  const [spanish, english] = labels[key];
  return <article className="store-section store-prose">
    <h1>{language(store.locale)(spanish, english)}</h1>
    <p className="store-policy">{store.policies[key]}</p>
  </article>;
}
