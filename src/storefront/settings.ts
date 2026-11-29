import type { SiteSetting } from "@/payload-types";
import type { Currency } from "@/src/commerce/money";

export type Locale = "es-MX" | "en-US";

function mediaURL(media: unknown): string | undefined {
  if (typeof media !== "object" || !media || !("url" in media) || typeof media.url !== "string") return;
  if (/^\/(?![\/\\])/.test(media.url) || /^https:\/\//i.test(media.url)) return media.url;
}

export function publicStoreSettings(settings?: Partial<SiteSetting>) {
  const branding = settings?.branding;
  const region = settings?.region;
  const locale: Locale = region?.locale === "en-US" ? "en-US" : "es-MX";
  const currency: Currency = region?.currency === "USD" || region?.currency === "JPY" ? region.currency : "MXN";
  return {
    name: branding?.name?.trim() || "ComElect",
    logo: mediaURL(branding?.logo),
    favicon: mediaURL(branding?.favicon),
    accent: /^#[0-9a-f]{6}$/i.test(branding?.accent ?? "") ? branding!.accent! : "#267875",
    font: branding?.font === "serif" ? "serif" : "system",
    locale,
    country: region?.country === "US" ? "US" : "MX",
    currency,
    contact: { email: settings?.contact?.email, phone: settings?.contact?.phone, address: settings?.contact?.address },
    social: { facebook: settings?.socialMedia?.facebook, instagram: settings?.socialMedia?.instagram,
      twitter: settings?.socialMedia?.twitter, tiktok: settings?.socialMedia?.tiktok, whatsapp: settings?.socialMedia?.whatsapp },
    seo: { title: settings?.seo?.title, description: settings?.seo?.description, keywords: settings?.seo?.keywords },
    shipping: { cost: settings?.shipping?.cost ?? 150, freeShippingThreshold: settings?.shipping?.freeShippingThreshold ?? 0, currency },
    policies: { privacy: settings?.policies?.privacy, shipping: settings?.policies?.shipping,
      returns: settings?.policies?.returns, terms: settings?.policies?.terms },
  };
}

export type StoreSettings = ReturnType<typeof publicStoreSettings>;
