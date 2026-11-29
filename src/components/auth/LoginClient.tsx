"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStorefront } from "@/src/storefront/context";
import { language } from "@/src/storefront/i18n";

export default function LoginClient({ register = false }: { register?: boolean }) {
  const { locale } = useStorefront();
  const t = language(locale);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const action = register ? t("Crear cuenta", "Create account") : t("Iniciar sesión", "Sign in");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(register ? "/api/users/create" : "/api/users/login", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(locale === "es-MX" && result.error ? result.error : register
          ? t("No pudimos crear tu cuenta.", "We couldn't create your account.")
          : t("Revisa tu correo y contraseña.", "Check your email and password."));
        return;
      }
      router.push(register ? "/login" : "/cuenta");
    } catch {
      setError(t("No hay conexión. Inténtalo otra vez.", "Connection unavailable. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return <section className="store-section store-prose">
    <h1>{action}</h1>
    <form className="store-form" onSubmit={submit}>
      {register && <>
        <label>{t("Nombre", "First name")}<input name="firstName" maxLength={80} autoComplete="given-name" required /></label>
        <label>{t("Apellidos", "Last name")}<input name="lastName" maxLength={80} autoComplete="family-name" required /></label>
      </>}
      <label>{t("Correo electrónico", "Email address")}<input name="email" type="email" maxLength={254} autoComplete="email" required /></label>
      <label>{t("Contraseña", "Password")}<input name="password" type="password" minLength={register ? 8 : 1}
        maxLength={128} autoComplete={register ? "new-password" : "current-password"} required /></label>
      {error && <p role="alert">{error}</p>}
      <button className="store-button" disabled={busy}>{action}</button>
    </form>
    <Link href={register ? "/login" : "/registro"}>{register ? t("Ya tengo cuenta", "I already have an account") : t("Crear cuenta", "Create account")}</Link>
  </section>;
}
