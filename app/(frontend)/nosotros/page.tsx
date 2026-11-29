import { RichText } from "@payloadcms/richtext-lexical/react";
import { getStoreSettings, storefrontPayload } from "@/src/storefront/server";
import { language } from "@/src/storefront/i18n";

export default async function AboutStorePage() {
  const [store, payload] = await Promise.all([getStoreSettings(), storefrontPayload()]);
  const t = language(store.locale);
  const about = await payload.findGlobal({ slug: "about-page", overrideAccess: false, depth: 1 });
  return <article className="store-section store-prose">
    <h1>{t("Sobre la tienda", "About the store")}</h1>
    <p>{store.name}</p>
    {about.story?.content?.root?.children.length > 0 && <RichText data={about.story.content} />}
    {about.mission?.description && <section><h2>{t("Misión", "Mission")}</h2><p>{about.mission.description}</p></section>}
    {about.vision?.description && <section><h2>{t("Visión", "Vision")}</h2><p>{about.vision.description}</p></section>}
  </article>;
}
