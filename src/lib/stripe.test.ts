import { describe, it, expect } from "vitest";

describe("formatAmountForStripe (pure logic)", () => {
  const formatAmountForStripe = (amount: number): number => {
    return Math.round(amount * 100);
  };

  it("converts pesos to centavos correctly", () => {
    expect(formatAmountForStripe(100)).toBe(10000);
    expect(formatAmountForStripe(0)).toBe(0);
    expect(formatAmountForStripe(1)).toBe(100);
    expect(formatAmountForStripe(0.5)).toBe(50);
  });

  it("rounds to nearest centavo", () => {
    expect(formatAmountForStripe(0.999)).toBe(100);
    expect(formatAmountForStripe(0.001)).toBe(0);
  });

  it("handles large amounts without overflow", () => {
    expect(formatAmountForStripe(999999.99)).toBe(99999999);
  });

  it("handles negative amounts", () => {
    expect(formatAmountForStripe(-10)).toBe(-1000);
    expect(formatAmountForStripe(-0.5)).toBe(-50);
  });
});

describe("formatAmountFromStripe (pure logic)", () => {
  const formatAmountFromStripe = (amount: number): number => {
    return amount / 100;
  };

  it("converts centavos to pesos correctly", () => {
    expect(formatAmountFromStripe(10000)).toBe(100);
    expect(formatAmountFromStripe(0)).toBe(0);
    expect(formatAmountFromStripe(100)).toBe(1);
    expect(formatAmountFromStripe(50)).toBe(0.5);
  });

  it("preserves decimal precision", () => {
    expect(formatAmountFromStripe(1)).toBe(0.01);
    expect(formatAmountFromStripe(999)).toBe(9.99);
  });

  it("handles negative amounts", () => {
    expect(formatAmountFromStripe(-1000)).toBe(-10);
  });
});

describe("stripe amount roundtrip", () => {
  const formatAmountForStripe = (amount: number): number =>
    Math.round(amount * 100);
  const formatAmountFromStripe = (amount: number): number => amount / 100;

  it("formatAmountFromStripe reverses formatAmountForStripe", () => {
    const amounts = [0, 0.01, 1, 5.99, 100, 999.99, 1500.5];
    for (const amount of amounts) {
      const centrifuged = formatAmountForStripe(amount);
      const back = formatAmountFromStripe(centrifuged);
      expect(back).toBeCloseTo(amount, 2);
    }
  });
});

describe("stripe.ts FIX: lazy initialization prevents module-level crash", () => {
  it("imports without crashing even when STRIPE_SECRET_KEY is missing", async () => {
    const originalKey = process.env.STRIPE_SECRET_KEY;
    delete process.env.STRIPE_SECRET_KEY;

    try {
      const mod = await import("./stripe");
      expect(mod.formatAmountForStripe).toBeDefined();
      expect(mod.formatAmountFromStripe).toBeDefined();
      expect(mod.getStripe).toBeDefined();

      expect(() => mod.getStripe()).toThrow("STRIPE_SECRET_KEY");
    } finally {
      if (originalKey !== undefined) {
        process.env.STRIPE_SECRET_KEY = originalKey;
      }
    }
  });
});
