import { describe, expect, it } from "vitest";
import { paymentTransition, validatePayment, type PaymentSnapshot } from "../src/commerce/payment-state";

const payment: PaymentSnapshot = {
  id: "pi_checkout", reference: "checkout", amount: 10000, currency: "mxn",
  received: 10000, state: "succeeded",
};

describe("checkout payment transitions", () => {
  it("requires matching reference, intent, full amount and currency", () => {
    const expected = { id: "pi_checkout", reference: "checkout", amount: 10000, currency: "MXN" };
    expect(() => validatePayment(payment, expected)).not.toThrow();
    for (const alteration of [{ id: "pi_other" }, { reference: "other" }, { amount: 10001 }, { currency: "usd" }, { received: 9999 }]) {
      expect(() => validatePayment({ ...payment, ...alteration }, expected)).toThrow();
    }
  });

  it("protects paid orders from duplicate success and delayed failures", () => {
    expect(paymentTransition("failed", "held", "succeeded")).toEqual({ payment: "paid", reservation: "consumed" });
    expect(paymentTransition("paid", "consumed", "succeeded")).toBeNull();
    expect(paymentTransition("paid", "consumed", "failed")).toBeNull();
  });

  it("retains stock during uncertainty and releases on cancellation", () => {
    expect(paymentTransition("pending", "held", "processing")).toEqual({ payment: "processing", reservation: "held" });
    expect(paymentTransition("processing", "held", "failed")).toEqual({ payment: "failed", reservation: "held" });
    expect(paymentTransition("failed", "held", "canceled")).toEqual({ payment: "canceled", reservation: "released" });
    expect(paymentTransition("canceled", "released", "succeeded")).toEqual({ payment: "paid", reservation: "released" });
  });
});
