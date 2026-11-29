import { expect, type Locator, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { controlOrigin, shopOrigin } from "./network.js";

export const admin = { email: "admin@example.test", password: "Browser-fixture-password-1" };
export const customer = { email: "customer@example.test", password: "Browser-fixture-password-2" };
export const setupCode = "browser-only-setup-code-0123456789ABC";

export async function capture(page: Page, title: string, mask: Locator[] = []) {
  if (process.env.COMELECT_VISUAL === "1") {
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const fullPage = ["checkout-contact", "checkout-quote", "checkout-declined"].includes(title);
    if (fullPage) await page.evaluate(() => scrollTo({ top: 0, left: 0, behavior: "instant" }));
    await expect(page).toHaveScreenshot(title + ".png", { mask, fullPage });
  }
}

export async function selectProduct(page: Page, locale: string) {
  await page.goto("/productos/demo-cuaderno-marea");
  await expect(page.getByRole("heading", { name: "Cuaderno Marea" })).toBeVisible();
  await page.getByLabel(locale === "es-MX" ? "Variante" : "Variant").selectOption({ label: "Color: Arcilla" });
}

export async function signIn(page: Page, account: typeof customer) {
  await page.getByLabel("Email address").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function fillCheckout(page: Page, email?: string) {
  if (email) {
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("First name").fill("Alicia");
    await page.getByLabel("Last name").fill("Example");
  }
  for (const [label, value] of Object.entries({
    Phone: "5512345678", "Street address and neighborhood": "Calle Ejemplo 1, Centro",
    City: "Ciudad de México", State: "Ciudad de México", "Postal code": "06000",
  })) await page.getByLabel(label, { exact: true }).fill(value);
}

export async function stripeElement(page: Page) {
  const script = await readFile(resolve("tests/browser/stripe-element.js"), "utf8");
  await page.route(/^https:\/\/js\.stripe\.com\//, (route) => route.fulfill({
    contentType: "application/javascript", body: script,
  }));
  await page.route(/^https:\/\/api\.stripe\.com\/v1\/payment_intents\//, async (route) => {
    if (new URL(page.url()).origin !== shopOrigin) return route.abort();
    const headers = { "access-control-allow-origin": shopOrigin, "access-control-allow-methods": "POST, OPTIONS" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const endpoint = new URL(route.request().url());
    const result = await fetch(controlOrigin + "/confirm" + endpoint.pathname, {
      method: "POST", body: route.request().postData() ?? "",
      headers: { "content-type": "application/x-www-form-urlencoded" },
    }).catch(() => null);
    if (!result) return route.abort();
    return route.fulfill({ status: result.status, headers, contentType: "application/json", body: await result.text() });
  });
}
