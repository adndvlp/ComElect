import { describe, expect, it } from "vitest";
import { quoteInput } from "@/src/commerce/inputs";
import { priceCheckout } from "@/src/commerce/pricing";

const product = {
  id: 4, sku: "MRV-4", title: "Playera", active: true, priceMinor: 10999,
  available: 3, sizes: ["M"], personalization: { standard: 1501, official: 1900 },
};
const settings = { shippingMinor: 0, freeThresholdMinor: 0, productTaxBps: 1000, shippingTaxBps: 0 };

describe("server pricing", () => {
  it("uses catalog prices, honors a zero shipping fee, and calculates inclusive tax per line", () => {
    const { items } = quoteInput.parse({ items: [{
      productId: 4, quantity: 2, size: "M", price: 1,
      personalization: { type: "standard", name: "Ana", number: "7", price: 1 },
    }] });
    const quote = priceCheckout(items, [product], settings);
    expect(quote).toMatchObject({ subtotalMinor: 25000, shippingMinor: 0, taxMinor: 2273, totalMinor: 25000 });
    expect(quote.lines[0]).toMatchObject({ priceMinor: 10999, personalizationMinor: 1501, taxMinor: 2273 });
  });

  it("checks inventory for all lines of the same product together", () => {
    expect(() => priceCheckout([
      { productId: 4, quantity: 2, size: "M" }, { productId: 4, quantity: 2, size: "M" },
    ], [product], settings)).toThrow(/stock/i);
  });

  it("rejects fractional quantities and options not sold by the store", () => {
    expect(quoteInput.safeParse({ items: [{ productId: 4, quantity: 1.5 }] }).success).toBe(false);
    expect(() => priceCheckout([{ productId: 4, quantity: 1, size: "XL" }], [product], settings)).toThrow(/talla/i);
  });
});
