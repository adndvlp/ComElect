import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-12-15.clover",
  typescript: true,
});

export const formatAmountForStripe = (amount: number): number => {
  return Math.round(amount * 100); // Stripe usa centavos
};

export const formatAmountFromStripe = (amount: number): number => {
  return amount / 100;
};
