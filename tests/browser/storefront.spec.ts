import { expect, test } from "@playwright/test";
import { catalogOrigin, controlOrigin, shopOrigin } from "./network.js";
import { admin, capture, customer, fillCheckout, selectProduct, signIn, stripeElement, setupCode } from "./support.js";

const sameOrigin = { headers: { Origin: shopOrigin } };

test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) => {
    const { origin } = new URL(route.request().url());
    return origin === shopOrigin || origin === catalogOrigin
      ? route.continue() : route.abort();
  });
});

test("first administrator, settings, catalog and variants", async ({ page }) => {
  expect((await page.request.get("/api/v1/commerce/export/orders", sameOrigin)).status()).toBe(401);
  await page.goto("/admin");
  await expect(page).toHaveURL(/create-first-user/);
  await page.waitForLoadState("networkidle");
  await expect(page.locator('input[name="email"]')).toBeVisible();
  await capture(page, "admin-setup");
  await page.locator('input[name="email"]').fill(admin.email);
  await page.locator('input[name="firstName"]').fill("Fixture");
  await page.locator('input[name="lastName"]').fill("Administrator");
  await page.locator('input[name="setupCode"]').fill(setupCode);
  // The first-user form belongs to Payload and can differ from the storefront form.
  const passwordFields = page.locator('input[type="password"]');
  for (const field of await passwordFields.all()) await field.fill(admin.password);
  const registration = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/users/first-register" && response.request().method() === "POST");
  await page.getByRole("button", { name: /crear|create/i }).click();
  const created = await registration;
  expect(created.ok()).toBe(true);
  expect((await created.text()).includes(setupCode)).toBe(false);
  await expect(page).toHaveURL(/\/admin\/?$/);
  await capture(page, "admin-dashboard");
  const cookie = (await page.context().cookies(shopOrigin)).find(({ name }) => name === "payload-token");
  expect(cookie).toMatchObject({ secure: true, httpOnly: true });
  const catalog = await page.request.get("/api/v1/commerce/export/products?limit=1", sameOrigin);
  expect(catalog.status()).toBe(200);
  expect(catalog.headers()["cache-control"]).toBe("no-store");
  const first = await catalog.json();
  expect(first).toMatchObject({ version: 1, resource: "products", items: [{ title: "Cuaderno Marea" }] });
  expect(first.next).toEqual(first.items[0].id);
  const more = await page.request.get("/api/v1/commerce/export/products?limit=1&after=" + first.next, sameOrigin);
  expect(await more.json()).toMatchObject({ next: null, items: [{ title: "Taza Bruma" }] });
  expect((await page.request.get("/api/v1/commerce/export/users", sameOrigin)).status()).toBe(404);
  expect((await page.request.get("/api/v1/commerce/export/orders?limit=101", sameOrigin)).status()).toBe(400);

  for (const [path, screenshot, heading] of [
    ["globals/site-settings", "admin-settings", /configuraci|settings/i],
    ["globals/about-page", "admin-about", /nosotros|about/i],
    ["collections/products", "admin-products", /productos|products/i],
    ["collections/product-variants", "admin-variants", /variantes|variants/i],
    ["collections/orders", "admin-orders", /pedidos|orders/i],
    ["collections/media", "admin-media", /media|archivos/i],
    ["collections/users", "admin-users", /usuarios|users/i],
    ["collections/categories", "admin-categories", /categorías|categories/i],
  ] as const) {
    await page.goto("/admin/" + path);
    await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();
    await capture(page, screenshot);
  }
  await page.goto("/admin/collections/products/" + first.items[0].id);
  await expect(page.getByRole("textbox", { name: /nombre del producto|product name/i })).toHaveValue("Cuaderno Marea");
  await expect(page.getByText(/Cuaderno de 96 hojas/)).toBeVisible();
  await capture(page, "admin-product-edit", [page.locator(".doc-controls__meta")]);
  const variants = await page.request.get("/api/v1/commerce/export/product-variants", sameOrigin);
  const variant = (await variants.json()).items.find(({ sku }: { sku: string }) => sku === "DEMO-MAREA-ARCILLA");
  await page.goto("/admin/collections/product-variants/" + variant.id);
  await expect(page.getByRole("textbox", { name: "SKU" })).toHaveValue("DEMO-MAREA-ARCILLA");
  await capture(page, "admin-variant-edit", [page.locator(".doc-controls__meta")]);
  await expect((await page.request.post("/api/globals/site-settings", { ...sameOrigin, data: {
    policies: {
      privacy: "Datos de una tienda de demostración.",
      shipping: "Envíos disponibles en México.",
      returns: "Contacta a la tienda para una devolución.",
      terms: "Condiciones de la tienda de demostración.",
    },
    shipping: { currency: "MXN", cost: 0 },
  } })).ok()).toBe(true);
});

test("storefront navigation, search and account in Spanish and English", async ({ page }) => {
  for (const locale of ["es-MX", "en-US"]) {
    const en = locale === "en-US";
    if (en) {
      const login = await page.request.post("/api/users/login", { ...sameOrigin, data: admin });
      expect(login.ok()).toBe(true);
      expect((await page.request.post("/api/globals/site-settings", { ...sameOrigin, data: { region: { locale } } })).ok()).toBe(true);
      await page.request.post("/api/users/logout", sameOrigin);
    }
    for (const [url, name, heading] of [
      ["/", "home", "ComElect"],
      ["/productos", "catalog", en ? "Catalog" : "Catálogo"],
      ["/nosotros", "about", en ? "About the store" : "Sobre la tienda"],
      ["/login", "login", en ? "Sign in" : "Iniciar sesión"],
      ["/registro", "register", en ? "Create account" : "Crear cuenta"],
      ["/carrito", "cart-empty", en ? "Cart" : "Carrito"],
      ["/checkout", "checkout-empty", en ? "Your cart is empty" : "Tu carrito está vacío"],
      ["/checkout/success", "confirmation-error", en ? "We couldn't look up the order" : "No pudimos consultar el pedido"],
      ["/rastrear-pedido", "tracking", en ? /Track/ : /Rastrear/],
      ["/politicas/privacy", "privacy", en ? "Privacy" : "Privacidad"],
      ["/politicas/shipping", "shipping", en ? "Shipping" : "Envíos"],
      ["/politicas/returns", "returns", en ? "Returns" : "Devoluciones"],
      ["/politicas/terms", "terms", en ? "Terms" : "Términos"],
    ] as const) {
      await page.goto(url);
      await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
      await capture(page, name + "-" + locale);
    }
    await page.goto("/productos");
    await page.getByRole("searchbox").fill("Marea");
    await page.getByRole("button", { name: /aplicar|apply/i }).click();
    await expect(page.getByRole("link", { name: /Cuaderno Marea/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Taza Bruma/ })).toHaveCount(0);
    await page.getByRole("searchbox").fill("zero results xyz");
    await page.getByRole("button", { name: /aplicar|apply/i }).click();
    await expect(page.getByRole("link", { name: /Cuaderno Marea/ })).toHaveCount(0);
    await capture(page, "catalog-empty-" + locale);
    await selectProduct(page, locale);
    await capture(page, "product-" + locale);
    const missing = await page.goto("/productos/no-such-product");
    expect(missing?.status()).toBe(404);
    await capture(page, "not-found-" + locale);
  }

  await page.goto("/registro");
  await page.getByLabel("First name").fill("Alicia");
  await page.getByLabel("Last name").fill("Example");
  await page.getByLabel("Email address").fill(customer.email);
  await page.getByLabel("Password").fill(customer.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/login$/);
  const rejectedLogin = page.waitForResponse((response) => response.url().endsWith("/api/users/login"));
  await signIn(page, { ...customer, password: "incorrect-test-password" });
  expect((await rejectedLogin).status()).toBe(401);
  await expect(page.getByText("Check your email and password.", { exact: true })).toBeVisible();
  await capture(page, "login-error");
  await signIn(page, customer);
  await expect(page).toHaveURL(/\/cuenta$/);
  await expect(page.getByText("You have no orders yet.")).toBeVisible();
  await capture(page, "account-empty");
  expect((await page.request.get("/api/v1/commerce/export/orders", sameOrigin)).status()).toBe(403);
  const adminUsers = await page.request.get("/api/users", sameOrigin);
  expect((await adminUsers.json()).docs.map(({ email }: { email: string }) => email)).toEqual([customer.email]);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(shopOrigin + "/");
  expect(await (await page.request.get("/api/users/me", sameOrigin)).json()).toEqual({ user: null });
});

test("a guest can retry a decline, pay, and open their tracking link on another browser", async ({ page, browser }) => {
  await stripeElement(page);
  await selectProduct(page, "en-US");
  await page.getByRole("button", { name: /add to cart/i }).click();
  await page.getByRole("status").filter({ hasText: "Added. View cart" }).click();
  await expect(page.getByText("Color: Arcilla")).toBeVisible();
  await capture(page, "cart-with-variant");
  await page.getByRole("link", { name: /checkout/i }).click();
  await fillCheckout(page, "guest@example.test");
  await capture(page, "checkout-contact");
  await page.getByRole("button", { name: "Review total" }).click();
  await expect(page.getByRole("heading", { name: "Order summary" })).toBeVisible();
  await capture(page, "checkout-quote");
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.getByLabel("Test card outcome").selectOption("declined");
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page.getByText("Your card was declined.", { exact: true })).toBeVisible();
  await capture(page, "checkout-declined");
  await page.getByLabel("Test card outcome").selectOption("succeeded");
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page.getByRole("heading", { name: "Payment confirmed" })).toBeVisible();
  const confirmationNumber = page.locator('[class*="orderNumber"]');
  await expect(confirmationNumber).toHaveText(/^ORD-[A-F0-9-]{36}$/);
  const orderNumber = await confirmationNumber.innerText();
  await capture(page, "confirmation-paid", [confirmationNumber]);
  const order = new URL(page.url()).searchParams.get("order");
  expect(order).toBeTruthy();
  await page.goto("/carrito");
  await expect(page.getByText("Your cart is empty.")).toBeVisible();

  const outside = await browser.newPage({
    viewport: page.viewportSize() ?? undefined, timezoneId: "America/Mexico_City", locale: "es-MX",
    colorScheme: "light", reducedMotion: "reduce", ignoreHTTPSErrors: true,
  });
  try {
    expect((await outside.request.get(new URL("/api/v1/commerce/orders/" + order, page.url()).toString())).status()).toBe(404);
    await expect.poll(async () => {
      const mail = await page.request.get(controlOrigin + "/mail");
      return (await mail.json()).links.length;
    }, { timeout: 75_000, intervals: [500, 1_000, 2_000] }).toBeGreaterThan(0);
    const { links } = await (await page.request.get(controlOrigin + "/mail")).json();
    await outside.goto(links[0]);
    await expect(outside.getByText("Payment: Paid", { exact: true })).toBeVisible();
    const trackingNumber = outside.getByRole("heading", { level: 2 });
    await expect(trackingNumber).toHaveText(orderNumber);
    if (process.env.COMELECT_VISUAL === "1") {
      // A fixed order number keeps the heading's line breaks stable even when its text is masked.
      await trackingNumber.evaluate((heading) => {
        heading.textContent = "ORD-00000000-0000-4000-8000-000000000000";
      });
    }
    await capture(outside, "tracking-paid", [trackingNumber]);
    await outside.goto(shopOrigin + "/rastrear-pedido?fixture=invalid#token=" + "a".repeat(43));
    await expect(outside.getByText(/This link expired/)).toBeVisible();
    await capture(outside, "tracking-invalid");
  } finally {
    await outside.close();
  }
});

test("a signed-in buyer sees a pending payment become paid and appear in order history", async ({ page }) => {
  await page.goto("/login");
  await signIn(page, customer);
  await expect(page).toHaveURL(/\/cuenta$/);
  await stripeElement(page);
  await selectProduct(page, "en-US");
  await page.getByRole("button", { name: /add to cart/i }).click();
  await page.getByRole("status").filter({ hasText: "Added. View cart" }).click();
  await page.getByRole("link", { name: "Checkout", exact: true }).click();
  await expect(page.getByLabel("Email address")).not.toBeEditable();
  await fillCheckout(page);
  await page.getByRole("button", { name: "Review total" }).click();
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await page.getByLabel("Test card outcome").selectOption("processing");
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page.getByRole("heading", { name: "Payment verification pending" })).toBeVisible();
  await capture(page, "confirmation-pending", [page.locator('[class*="orderNumber"]')]);
  const order = new URL(page.url()).searchParams.get("order");
  expect((await page.request.post(controlOrigin + "/settle/" + order)).ok()).toBe(true);
  await expect(page.getByRole("heading", { name: "Payment confirmed" })).toBeVisible();
  await page.goto("/cuenta");
  await expect(page.getByText(/paid|payment confirmed/i).first()).toBeVisible();
  await capture(page, "account-order", [page.locator(".store-panel > h3"), page.locator(".store-panel > p").first()]);
  await page.request.post("/api/users/logout", sameOrigin);
  expect((await page.request.post("/api/users/login", { ...sameOrigin, data: admin })).ok()).toBe(true);
  const exports = await page.request.get("/api/v1/commerce/export/orders", sameOrigin);
  const result = await exports.json();
  expect(result.items).toHaveLength(2);
  for (const item of result.items) {
    expect(item).toMatchObject({ currency: "MXN", paymentStatus: "paid", totalMinor: 27900 });
    expect(item).not.toHaveProperty("guestEmail");
    expect(item).not.toHaveProperty("stripePaymentIntentId");
  }
});

test("catalog mode works without Stripe or SMTP", async ({ page }) => {
  await page.goto(catalogOrigin + "/productos/demo-cuaderno-marea");
  await expect(page.getByRole("heading", { name: "Cuaderno Marea" })).toBeVisible();
  await expect(page.getByLabel("Variant")).toBeVisible();
  await capture(page, "catalog-mode-product");
  await page.goto(catalogOrigin + "/checkout");
  await expect(page.getByRole("heading", { name: "Online checkout unavailable" })).toBeVisible();
  await capture(page, "catalog-mode-checkout");
  const ready = await page.request.get(catalogOrigin + "/api/v1/commerce/health/ready");
  expect(await ready.json()).toEqual({ status: "ok" });
});
