import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import "./globals.css";
import { StorefrontProvider } from "@/src/storefront/context";
import { getStoreSettings } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const store = await getStoreSettings();
  return {
    title: { default: store.seo.title || store.name, template: `%s | ${store.name}` },
    description: store.seo.description ?? undefined,
    keywords: store.seo.keywords ?? undefined,
    icons: { icon: store.favicon ?? "/comelect-icon.svg" },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const store = await getStoreSettings();
  const t = language(store.locale);
  const style = {
    "--store-accent": store.accent,
    "--store-font": store.font === "serif" ? "Georgia, serif" : "system-ui, sans-serif",
  } as CSSProperties;
  const policies = [
    ["privacy", t("Privacidad", "Privacy")], ["shipping", t("Envíos", "Shipping")],
    ["returns", t("Devoluciones", "Returns")], ["terms", t("Términos", "Terms")],
  ] as const;
  const socialLinks = [
    ["Instagram", store.social.instagram], ["Facebook", store.social.facebook],
    ["X", store.social.twitter], ["TikTok", store.social.tiktok],
    ["WhatsApp", /^\d{7,15}$/.test(store.social.whatsapp ?? "") ? `https://wa.me/${store.social.whatsapp}` : null],
  ].filter((entry): entry is [string, string] => typeof entry[1] === "string" && /^https:\/\//i.test(entry[1]));
  return <html lang={store.locale} data-scroll-behavior="smooth">
    <body className="storefront" style={style}>
      <StorefrontProvider store={store}>
        <header className="store-header">
          <Link href="/" className="store-brand">
            {store.logo && <img src={store.logo} alt="" width={42} height={42} />}
            <span>{store.name}</span>
          </Link>
          <nav aria-label={t("Navegación principal", "Main navigation")}>
            <Link href="/productos">{t("Catálogo", "Catalog")}</Link>
            <Link href="/rastrear-pedido">{t("Rastrear pedido", "Track order")}</Link>
            <Link href="/cuenta">{t("Cuenta", "Account")}</Link>
            <Link href="/carrito">{t("Carrito", "Cart")}</Link>
          </nav>
        </header>
        <main className="store-main">{children}</main>
        <footer className="store-footer">
          <div>
            <strong>{store.name}</strong>
            {store.contact.email && <a href={`mailto:${store.contact.email}`}>{store.contact.email}</a>}
            {store.contact.phone && <a href={`tel:${store.contact.phone}`}>{store.contact.phone}</a>}
            {store.contact.address && <address>{store.contact.address}</address>}
          </div>
          <nav aria-label={t("Información de la tienda", "Store information")}>
            <Link href="/nosotros">{t("Sobre la tienda", "About the store")}</Link>
            {policies.filter(([key]) => store.policies[key]).map(([key, label]) =>
              <Link key={key} href={`/politicas/${key}`}>{label}</Link>)}
            {socialLinks.map(([name, url]) => <a key={name} href={url}>{name}</a>)}
          </nav>
        </footer>
      </StorefrontProvider>
    </body>
  </html>;
}
