"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useAuth } from "@/src/hooks/useAuth";
import { useCart } from "@/src/hooks/useCart";
import type { CheckoutQuote } from "@/src/commerce/pricing";
import { formatMoney, minorToMajor } from "@/src/commerce/money";
import { useStorefront } from "@/src/storefront/context";
import { language } from "@/src/storefront/i18n";
import styles from "./CheckoutClient.module.css";

type Quote = CheckoutQuote & { id: string };
type Payment = { reference: string; clientSecret?: string; publishableKey?: string };
type ApiError = { code?: string; message?: string };

function PaymentForm({ reference, total }: { reference: string; total: string }) {
  const t = language(useStorefront().locale);
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function pay(event: FormEvent) {
    event.preventDefault();
    if (!stripe || !elements || busy) return;
    setBusy(true);
    setError("");
    const returnUrl = new URL("/checkout/success", window.location.origin);
    returnUrl.searchParams.set("order", reference);
    try {
      const result = await stripe.confirmPayment({
        elements, confirmParams: { return_url: returnUrl.toString() }, redirect: "if_required",
      });
      if (result.error) {
        setError(result.error.message ?? t("Revisa tus datos de pago e inténtalo de nuevo.", "Check your payment details and try again."));
        return;
      }
      window.location.assign(returnUrl);
    } catch {
      setError(t("No pudimos comunicar el resultado del pago.", "We couldn't retrieve the payment result."));
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={pay}>
    <div className={styles.paymentElement}><PaymentElement /></div>
    {error && <p role="alert" className={styles.errorMessage}>{error}</p>}
    <button className={styles.submitButton} disabled={!stripe || !elements || busy}>
      {busy ? t("Procesando…", "Processing…") : `${t("Pagar", "Pay")} ${total}`}
    </button>
    {error && <p><Link href={`/checkout/success?order=${reference}`}>{t("Consultar estado del pedido", "Check order status")}</Link></p>}
  </form>;
}

const contactFields = [
  { name: "firstName", label: "Nombre", english: "First name", autoComplete: "given-name", maxLength: 80 },
  { name: "lastName", label: "Apellidos", english: "Last name", autoComplete: "family-name", maxLength: 80 },
  { name: "email", label: "Correo electrónico", english: "Email address", type: "email", autoComplete: "email", maxLength: 254 },
  { name: "phone", label: "Teléfono", english: "Phone", type: "tel", autoComplete: "tel", maxLength: 30 },
  { name: "street", label: "Calle, número y colonia", english: "Street address and neighborhood", autoComplete: "street-address", maxLength: 180 },
  { name: "city", label: "Ciudad o municipio", english: "City", autoComplete: "address-level2", maxLength: 80 },
  { name: "state", label: "Estado", english: "State", autoComplete: "address-level1", maxLength: 80 },
  { name: "zipCode", label: "Código postal", english: "Postal code", autoComplete: "postal-code", pattern: "[0-9]{5}", maxLength: 5 },
] as const;

export default function CheckoutClient({ online = true, guests = true }: { online?: boolean; guests?: boolean }) {
  const store = useStorefront();
  const t = language(store.locale);
  const { items, isLoaded } = useCart();
  const { user, loading: authLoading } = useAuth();
  const [contact, setContact] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<Quote>();
  const [payment, setPayment] = useState<Payment>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ key: string; purchased: typeof items }>(null);
  const stripe = useMemo(() => payment?.publishableKey ? loadStripe(payment.publishableKey) : null, [payment?.publishableKey]);

  const currency = quote?.currency ?? store.currency;
  const format = (amount: number) => formatMoney(minorToMajor(amount, currency), currency, store.locale);

  async function getQuote(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/commerce/checkout/quote", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items.map(({ id, variantId, quantity, size, personalization }) => ({
          productId: Number(id), variantId, quantity, size, personalization,
        })) }),
      });
      const data: Quote & ApiError = await response.json();
      if (!response.ok) throw new Error((store.locale === "es-MX" ? data.message : undefined) ?? t("No pudimos calcular el total.", "We couldn't calculate your total."));
      attempt.current = { key: crypto.randomUUID(), purchased: items };
      setQuote(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("No pudimos calcular el total.", "We couldn't calculate your total."));
    } finally {
      setBusy(false);
    }
  }

  async function continueToPayment() {
    if (!quote || !attempt.current) return;
    setBusy(true);
    setError("");
    const { key, purchased } = attempt.current;
    try {
      const response = await fetch("/api/v1/commerce/checkout", {
        method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify({
          quoteId: quote.id, firstName: contact.firstName ?? user?.firstName,
          lastName: contact.lastName ?? user?.lastName, email: contact.email ?? user?.email, phone: contact.phone,
          address: { street: contact.street, city: contact.city, state: contact.state, zipCode: contact.zipCode, country: "MX" },
        }),
      });
      const data: Payment & ApiError = await response.json();
      if (!response.ok) {
        if (["quote_expired", "quote_changed", "insufficient_stock", "product_unavailable", "checkout_conflict"].includes(data.code ?? "")) {
          setQuote(undefined);
        }
        throw new Error((store.locale === "es-MX" ? data.message : undefined) ?? t("No pudimos iniciar el pago.", "We couldn't start your payment."));
      }
      sessionStorage.setItem(`comelect:purchase:${data.reference}`, JSON.stringify(purchased));
      setPayment(data);
      if (!data.clientSecret) window.location.assign(`/checkout/success?order=${data.reference}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("No pudimos iniciar el pago.", "We couldn't start your payment."));
    } finally {
      setBusy(false);
    }
  }

  if (!online || store.country !== "MX") return <section className="store-section">
    <h1>{t("Compra en línea no disponible", "Online checkout unavailable")}</h1>
    <Link href="/productos">{t("Ver catálogo", "Browse catalog")}</Link>
  </section>;
  if (!guests && !authLoading && !user) return <section className="store-section">
    <h1>{t("Inicia sesión para comprar", "Sign in to checkout")}</h1>
    <Link href="/login">{t("Iniciar sesión", "Sign in")}</Link>
  </section>;
  if (!isLoaded) return <div className={styles.loadingContainer}>{t("Cargando carrito…", "Loading cart…")}</div>;
  if (!items.length && !quote) return <div className={styles.errorContainer}>
    <h1>{t("Tu carrito está vacío", "Your cart is empty")}</h1>
    <Link className={styles.errorButton} href="/productos">{t("Ver productos", "Browse products")}</Link>
  </div>;

  return <section className={styles.container}>
    <div className={styles.backgroundOrb1} /><div className={styles.backgroundOrb2} />
    <header className={styles.header}><h1 className={styles.title}>{t("Finalizar compra", "Checkout")}</h1></header>
    <div className={styles.content}><div className={styles.form}>
      {!quote ? <form onSubmit={getQuote}>
        <h2 className={styles.stepTitle}>{t("Datos de contacto y de envío", "Contact and shipping details")}</h2>
        {contactFields.map((field) => {
          const { name, label, english, ...input } = field;
          const initial = name === "email" || name === "firstName" || name === "lastName" ? user?.[name] : "";
          return <div className={styles.inputGroup} key={name}>
            <label className={styles.label} htmlFor={name}>{t(label, english)}</label>
            <input {...input} name={name} id={name} className={styles.input}
              value={contact[name] ?? initial ?? ""} onChange={(e) => setContact({ ...contact, [name]: e.target.value })}
              readOnly={name === "email" && !!user} required />
          </div>;
        })}
        <p>{t("Envío a México", "Delivery to Mexico")}</p>
        <button className={styles.nextButton} disabled={busy}>{busy ? t("Calculando…", "Calculating…") : t("Revisar total", "Review total")}</button>
      </form> : <>
        <h2 className={styles.stepTitle}>{t("Resumen del pedido", "Order summary")}</h2>
        <ul>{quote.lines.map((line, index) => <li key={index}>
          {line.quantity} × {line.title}{line.size ? ` · ${t("Talla", "Size")} ${line.size}` : ""}{line.options?.length ? ` · ${line.options.map(({ name, value }) => `${name}: ${value}`).join(" · ")}` : ""} · {format(line.totalMinor)}
        </li>)}</ul>
        <dl className={styles.breakdown}>
          <dt>{t("Productos", "Products")}</dt><dd>{format(quote.subtotalMinor)}</dd>
          <dt>{t("Envío", "Shipping")}</dt><dd>{format(quote.shippingMinor)}</dd>
          {quote.taxMinor > 0 && <><dt>{t("Impuestos incluidos", "Taxes included")}</dt><dd>{format(quote.taxMinor)}</dd></>}
          <dt><strong>Total</strong></dt><dd><strong>{format(quote.totalMinor)}</strong></dd>
        </dl>
        {payment?.clientSecret && stripe ? <Elements stripe={stripe}
          options={{ clientSecret: payment.clientSecret, locale: store.locale === "en-US" ? "en" : "es" }}>
          <PaymentForm reference={payment.reference} total={format(quote.totalMinor)} />
        </Elements> : <div className={styles.buttonRow}>
          <button className={styles.backButton} disabled={busy} onClick={() => setQuote(undefined)}>{t("Volver", "Back")}</button>
          <button className={styles.submitButton} disabled={busy || !!payment} onClick={continueToPayment}>
            {busy ? t("Preparando pago…", "Starting payment…") : t("Continuar al pago", "Continue to payment")}
          </button>
        </div>}
      </>}
      {error && <p role="alert" className={styles.errorMessage}>{error}</p>}
    </div></div>
  </section>;
}
