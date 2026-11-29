import { describe, expect, it } from "vitest";
import { currencyDigits, minorToMajor, toMinor } from "../src/commerce/money";
import { optionSignature } from "../src/commerce/variant-options";
import { makeTrackingToken, trackingDigest } from "../src/commerce/tracking-token";
import { publicStoreSettings } from "../src/storefront/settings";

describe("store generalization", () => {
  it("uses currency-specific minor units and rejects lossy catalog amounts", () => {
    expect(currencyDigits("JPY")).toBe(0);
    expect(toMinor("1299", "JPY")).toBe(1299);
    expect(toMinor("19.95", "USD")).toBe(1995);
    expect(minorToMajor(1995, "USD")).toBe(19.95);
    expect(() => toMinor("19.95", "JPY")).toThrow();
  });

  it("validates option uniqueness regardless of order or letter case", () => {
    const options = [{ name: "Color", value: "Navy" }, { name: "Capacity", value: "1 L" }];
    expect(optionSignature(options)).toBe(optionSignature([
      { name: " capacity ", value: "1 l" }, { name: " color", value: "navy " },
    ]));
    expect(() => optionSignature([{ name: "Color", value: "Navy" }, { name: "COLOR", value: "White" }])).toThrow();
  });

  it("creates opaque tokens and stores a separate digest", () => {
    const token = makeTrackingToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(makeTrackingToken()).not.toBe(token);
    expect(trackingDigest(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(trackingDigest(token)).not.toContain(token);
  });

  it("selects public settings and provides a generic fallback", () => {
    const settings = publicStoreSettings({
      branding: { name: "Example shop", accent: "#2a5e64", font: "serif" },
      region: { locale: "en-US", country: "MX", currency: "JPY" },
      shipping: { currency: "JPY", cost: 0, freeShippingThreshold: 0 },
    });
    expect(settings).toMatchObject({ name: "Example shop", locale: "en-US", currency: "JPY", shipping: { cost: 0 } });
    expect(settings).not.toHaveProperty("commerce");
    expect(publicStoreSettings().name).toBe("ComElect");
  });
});
