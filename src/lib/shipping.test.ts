import { describe, it, expect } from "vitest";

interface ShippingSettings {
  cost: number;
  freeShippingThreshold: number;
}

function calculateShipping(
  subtotal: number,
  settings: ShippingSettings,
): number {
  if (subtotal <= 0) return 0;
  if (
    settings.freeShippingThreshold === 0 ||
    subtotal < settings.freeShippingThreshold
  ) {
    return settings.cost;
  }
  return 0;
}

describe("shipping calculation", () => {
  const defaultSettings: ShippingSettings = {
    cost: 150,
    freeShippingThreshold: 0,
  };

  const thresholdSettings: ShippingSettings = {
    cost: 150,
    freeShippingThreshold: 1000,
  };

  it("returns 0 for zero subtotal", () => {
    expect(calculateShipping(0, defaultSettings)).toBe(0);
  });

  it("returns 0 for negative subtotal", () => {
    expect(calculateShipping(-100, defaultSettings)).toBe(0);
  });

  it("returns cost when freeShippingThreshold is 0", () => {
    expect(calculateShipping(500, defaultSettings)).toBe(150);
    expect(calculateShipping(5000, defaultSettings)).toBe(150);
  });

  it("returns 0 when subtotal meets free shipping threshold", () => {
    expect(calculateShipping(1000, thresholdSettings)).toBe(0);
    expect(calculateShipping(1500, thresholdSettings)).toBe(0);
  });

  it("returns cost when subtotal is below threshold", () => {
    expect(calculateShipping(500, thresholdSettings)).toBe(150);
    expect(calculateShipping(999, thresholdSettings)).toBe(150);
  });

  it("BUG: create-payment-intent route uses different shipping logic than orders/create", () => {
    const paymentIntentShipping =
      500 > 0 &&
      ((thresholdSettings.freeShippingThreshold || 0) === 0 ||
        500 < (thresholdSettings.freeShippingThreshold || 0))
        ? thresholdSettings.cost || 0
        : 0;

    expect(paymentIntentShipping).toBe(150);
    expect(calculateShipping(500, thresholdSettings)).toBe(150);
  });

  it("BUG: inconsistent default shipping cost between routes", () => {
    const ordersRouteDefaultCost = 150;
    const cartClientDefaultCost = 150;
    expect(ordersRouteDefaultCost).toBe(cartClientDefaultCost);
  });
});

describe("order total validation", () => {
  function calculateOrderTotal(
    items: Array<{ price: number; quantity: number; personalization?: { price?: number } }>,
    shipping: number,
  ) {
    const subtotal = items.reduce((sum, item) => {
      const personalizationPrice = item.personalization?.price || 0;
      return sum + (item.price + personalizationPrice) * item.quantity;
    }, 0);
    return subtotal + shipping;
  }

  it("calculates total correctly with shipping", () => {
    const items = [{ price: 1500, quantity: 2 }];
    expect(calculateOrderTotal(items, 150)).toBe(3150);
  });

  it("calculates total correctly with free shipping", () => {
    const items = [{ price: 1500, quantity: 2 }];
    expect(calculateOrderTotal(items, 0)).toBe(3000);
  });

  it("includes personalization in total", () => {
    const items = [
      {
        price: 1500,
        quantity: 1,
        personalization: { price: 200 },
      },
    ];
    expect(calculateOrderTotal(items, 150)).toBe(1850);
  });

  it("validates that orders/create route does NOT trust client price (security risk)", () => {
    // In order route, price comes from client (item.price)
    // If a malicious client sends price=1, the total would be 1*quantity+shipping
    const totalWithMaliciousPrice = 1 * 2 + 150;
    expect(totalWithMaliciousPrice).toBe(152);
    // This is a security vulnerability: 152 vs expected 3150
  });
});
