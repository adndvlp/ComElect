import Stripe from "stripe";

// Lazy initialization to avoid build-time errors
let stripeInstance: Stripe | null = null;

export const getStripe = () => {
  if (!stripeInstance && process.env.STRIPE_SECRET_KEY) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-12-15.clover",
      typescript: true,
    });
  }
  return stripeInstance;
};

// For backwards compatibility
export const stripe = new Proxy({} as Stripe, {
  get(target, prop) {
    const instance = getStripe();
    if (!instance) {
      throw new Error("Stripe not initialized. STRIPE_SECRET_KEY is required.");
    }
    return (instance as any)[prop];
  },
});

export const formatAmountForStripe = (amount: number): number => {
  return Math.round(amount * 100); // Stripe usa centavos
};

export const formatAmountFromStripe = (amount: number): number => {
  return amount / 100;
};
