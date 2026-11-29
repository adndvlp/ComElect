"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useAuth } from "@/src/hooks/useAuth";
import { useCart } from "@/src/hooks/useCart";
import type { CheckoutQuote } from "@/src/commerce/pricing";
import styles from "./CheckoutClient.module.css";

type Quote = CheckoutQuote & { id: string };
type Payment = { reference: string; clientSecret?: string; publishableKey?: string };
type ApiError = { code?: string; message?: string };

const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", currencyDisplay: "code" });
const format = (amountMinor: number) => money.format(amountMinor / 100);

function PaymentForm({ reference, total }: { reference: string; total: string }) {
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
        setError(result.error.message ?? "Revisa tus datos de pago e inténtalo de nuevo.");
        return;
      }
      window.location.assign(returnUrl);
    } catch {
      setError("No pudimos comunicar el resultado del pago.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={pay}>
    <div className={styles.paymentElement}><PaymentElement /></div>
    {error && <p role="alert" className={styles.errorMessage}>{error}</p>}
    <button className={styles.submitButton} disabled={!stripe || !elements || busy}>
      {busy ? "Procesando…" : `Pagar ${total}`}
    </button>
    {error && <p><Link href={`/checkout/success?order=${reference}`}>Consultar estado del pedido</Link></p>}
  </form>;
}

const contactFields = [
  { name: "firstName", label: "Nombre", autoComplete: "given-name", maxLength: 80 },
  { name: "lastName", label: "Apellidos", autoComplete: "family-name", maxLength: 80 },
  { name: "email", label: "Correo electrónico", type: "email", autoComplete: "email", maxLength: 254 },
  { name: "phone", label: "Teléfono", type: "tel", autoComplete: "tel", maxLength: 30 },
  { name: "street", label: "Calle, número y colonia", autoComplete: "street-address", maxLength: 180 },
  { name: "city", label: "Ciudad o municipio", autoComplete: "address-level2", maxLength: 80 },
  { name: "state", label: "Estado", autoComplete: "address-level1", maxLength: 80 },
  { name: "zipCode", label: "Código postal", autoComplete: "postal-code", pattern: "[0-9]{5}", maxLength: 5 },
] as const;

export default function CheckoutClient() {
  const { items, isLoaded } = useCart();
  const { user } = useAuth();
  const [contact, setContact] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<Quote>();
  const [payment, setPayment] = useState<Payment>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ key: string; purchased: typeof items }>(null);
  const stripe = useMemo(() => payment?.publishableKey ? loadStripe(payment.publishableKey) : null, [payment?.publishableKey]);

  async function getQuote(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/commerce/checkout/quote", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items.map(({ id, quantity, size, personalization }) => ({
          productId: Number(id), quantity, size, personalization,
        })) }),
      });
      const data: Quote & ApiError = await response.json();
      if (!response.ok) throw new Error(data.message ?? "No pudimos calcular el total.");
      attempt.current = { key: crypto.randomUUID(), purchased: items };
      setQuote(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos calcular el total.");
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
        throw new Error(data.message ?? "No pudimos iniciar el pago.");
      }
      sessionStorage.setItem(`comelect:purchase:${data.reference}`, JSON.stringify(purchased));
      setPayment(data);
      if (!data.clientSecret) window.location.assign(`/checkout/success?order=${data.reference}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos iniciar el pago.");
    } finally {
      setBusy(false);
    }
  }

  if (!isLoaded) return <div className={styles.loadingContainer}>Cargando carrito…</div>;
  if (!items.length && !quote) return <div className={styles.errorContainer}>
    <h1>Tu carrito está vacío</h1>
    <Link className={styles.errorButton} href="/productos">Ver productos</Link>
  </div>;

  return <main className={styles.container}>
    <div className={styles.backgroundOrb1} /><div className={styles.backgroundOrb2} />
    <header className={styles.header}><h1 className={styles.title}>Finalizar compra</h1></header>
    <div className={styles.content}><div className={styles.form}>
      {!quote ? <form onSubmit={getQuote}>
        <h2 className={styles.stepTitle}>Datos de contacto y de envío</h2>
        {contactFields.map((field) => {
          const { name, label, ...input } = field;
          const initial = name === "email" || name === "firstName" || name === "lastName" ? user?.[name] : "";
          return <div className={styles.inputGroup} key={name}>
            <label className={styles.label} htmlFor={name}>{label}</label>
            <input {...input} name={name} id={name} className={styles.input}
              value={contact[name] ?? initial ?? ""} onChange={(e) => setContact({ ...contact, [name]: e.target.value })}
              readOnly={name === "email" && !!user} required />
          </div>;
        })}
        <p>Envío a México</p>
        <button className={styles.nextButton} disabled={busy}>{busy ? "Calculando…" : "Revisar total"}</button>
      </form> : <>
        <h2 className={styles.stepTitle}>Resumen del pedido</h2>
        <ul>{quote.lines.map((line, index) => <li key={index}>
          {line.quantity} × {line.title}{line.size ? ` · Talla ${line.size}` : ""} · {format(line.totalMinor)}
        </li>)}</ul>
        <dl className={styles.breakdown}>
          <dt>Productos</dt><dd>{format(quote.subtotalMinor)}</dd>
          <dt>Envío</dt><dd>{format(quote.shippingMinor)}</dd>
          {quote.taxMinor > 0 && <><dt>Impuestos incluidos</dt><dd>{format(quote.taxMinor)}</dd></>}
          <dt><strong>Total</strong></dt><dd><strong>{format(quote.totalMinor)}</strong></dd>
        </dl>
        {payment?.clientSecret && stripe ? <Elements stripe={stripe} options={{ clientSecret: payment.clientSecret }}>
          <PaymentForm reference={payment.reference} total={format(quote.totalMinor)} />
        </Elements> : <div className={styles.buttonRow}>
          <button className={styles.backButton} disabled={busy} onClick={() => setQuote(undefined)}>Volver</button>
          <button className={styles.submitButton} disabled={busy || !!payment} onClick={continueToPayment}>
            {busy ? "Preparando pago…" : "Continuar al pago"}
          </button>
        </div>}
      </>}
      {error && <p role="alert" className={styles.errorMessage}>{error}</p>}
    </div></div>
  </main>;
}
