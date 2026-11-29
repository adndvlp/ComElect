import { headers } from "next/headers";
import Link from "next/link";
import { getPayload } from "payload";
import config from "@/payload.config";
import { mailSettings } from "@/src/commerce/mail";

export default async function StoreChecklist() {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  if (user?.role !== "admin") return null;

  const [settings, catalog] = await Promise.all([
    payload.findGlobal({ slug: "site-settings", overrideAccess: false, user, depth: 0 }),
    payload.count({ collection: "products", overrideAccess: false, user, where: { isActive: { equals: true } } }),
  ]);
  const steps = [
    { title: "Marca e idioma", href: "/admin/globals/site-settings", done: !!settings.branding?.name },
    { title: "Catálogo", href: "/admin/collections/products", done: catalog.totalDocs > 0 },
    { title: "Envío", href: "/admin/globals/site-settings", done: settings.shipping?.cost != null },
    { title: "Pagos con tarjeta", done: process.env.PAYMENT_PROVIDER === "stripe" },
    { title: "Correo para pedidos invitados", done: !!mailSettings() },
    { title: "Revisar escaparate", href: "/" },
  ];
  return <section aria-labelledby="store-setup-heading">
    <h2 id="store-setup-heading">Configuración inicial de la tienda</h2>
    <ul>{steps.map(({ title, href, done }) => <li key={title}>
      {href ? <Link href={href}>{title}</Link> : title}
      {done != null && (done ? " · Configurado" : " · Pendiente")}
    </li>)}</ul>
  </section>;
}
