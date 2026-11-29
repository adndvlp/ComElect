import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CheckoutClient from "../src/components/checkout/CheckoutClient";
import CheckoutSuccessClient from "../src/components/checkout/CheckoutSuccessClient";

const testCart = vi.hoisted(() => {
  const item = { id: "42", title: "Precio anterior", price: 1, quantity: 1, size: "M", lineId: "fixture", image: "", slug: "jersey" };
  return { item, loaded: true, removePurchased: vi.fn().mockResolvedValue(undefined) };
});
const reference = "c9541ccc-963e-42a6-b202-b99d39a2fabb";
vi.mock("@/src/hooks/useAuth", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/src/hooks/useCart", () => ({
  useCart: () => ({ isLoaded: testCart.loaded, items: [testCart.item], removePurchased: testCart.removePurchased }),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams({
    order: "c9541ccc-963e-42a6-b202-b99d39a2fabb", redirect_status: "succeeded",
  }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  testCart.removePurchased.mockClear();
  testCart.loaded = true;
  sessionStorage.clear();
});

describe("storefront checkout", () => {
  it("shows the cart loading state until its contents are available", () => {
    testCart.loaded = false;
    const { rerender } = render(<CheckoutClient />);
    expect(screen.getByText("Cargando carrito…")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Revisar total" })).toBeNull();
    testCart.loaded = true;
    rerender(<CheckoutClient />);
    expect(screen.getByRole("button", { name: "Revisar total" })).toBeVisible();
  });

  it("asks visitors to sign in when guest checkout is disabled", () => {
    render(<CheckoutClient guests={false} />);
    expect(screen.getByRole("heading", { name: "Inicia sesión para comprar" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toHaveAttribute("href", "/login");
  });

  it("reviews the server's total before opening the card form", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({
      id: reference, subtotalMinor: 11600, shippingMinor: 0, taxMinor: 1600, totalMinor: 11600,
      lines: [{ quantity: 1, title: "Jersey del catálogo", size: "M", totalMinor: 11600 }],
    }));
    vi.stubGlobal("fetch", fetch);
    render(<CheckoutClient />);
    for (const [field, value] of [
      ["Nombre", "Ana"], ["Apellidos", "Prueba"], ["Correo electrónico", "ana@example.invalid"],
      ["Teléfono", "5555555555"], ["Calle, número y colonia", "Calle de prueba 1"],
      ["Ciudad o municipio", "Ciudad de México"], ["Estado", "CDMX"], ["Código postal", "06000"],
    ]) {
      fireEvent.change(screen.getByLabelText(field), { target: { value } });
    }
    fireEvent.click(screen.getByRole("button", { name: "Revisar total" }));
    await screen.findByRole("heading", { name: "Resumen del pedido" });
    expect(screen.getByText(/Jersey del catálogo · Talla M/)).toBeVisible();
    expect(screen.getByText("Impuestos incluidos")).toBeVisible();
    expect(screen.getByRole("button", { name: "Continuar al pago" })).toBeVisible();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ items: [{ productId: 42, quantity: 1, size: "M" }] });
  });

  it("keeps the cart when the redirect says succeeded but the server says pending", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ orderNumber: "ORD-PENDING", paymentStatus: "pending" })));
    sessionStorage.setItem("comelect:purchase:" + reference, JSON.stringify([testCart.item]));
    render(<CheckoutSuccessClient />);
    await screen.findByText("ORD-PENDING");
    expect(screen.getByRole("heading", { name: "Pago por verificar" })).toBeVisible();
    expect(testCart.removePurchased).not.toHaveBeenCalled();
  });

  it("removes only the saved purchase after the server confirms payment", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ orderNumber: "ORD-PAID", paymentStatus: "paid" })));
    sessionStorage.setItem("comelect:purchase:" + reference, JSON.stringify([testCart.item]));
    render(<CheckoutSuccessClient />);
    await screen.findByRole("heading", { name: "Pago confirmado" });
    await waitFor(() => expect(testCart.removePurchased).toHaveBeenCalledExactlyOnceWith(reference, [testCart.item]));
  });
});
