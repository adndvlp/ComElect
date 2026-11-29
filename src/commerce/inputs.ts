import { z } from "zod";

const name = z.string().trim().min(1).max(80);
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const registrationInput = z.object({
  firstName: name,
  lastName: name,
  email,
  password: z.string().min(8).max(128),
});

export const cartLineInput = z.object({
  productId: z.number().int().positive().max(2147483647),
  variantId: z.number().int().positive().max(2147483647).optional(),
  quantity: z.number().int().min(1).max(100),
  size: z.string().trim().min(1).max(30).optional(),
  personalization: z.object({
    type: z.enum(["standard", "official"]),
    name: z.string().trim().max(40),
    number: z.string().trim().regex(/^\d{0,3}$/),
  }).optional(),
});

export const quoteInput = z.object({ items: z.array(cartLineInput).min(1).max(50) });

export const checkoutInput = z.object({
  quoteId: z.uuid(),
  email,
  firstName: name,
  lastName: name,
  phone: z.string().trim().regex(/^[+\d() .-]{7,30}$/).refine((value) => {
    const digits = value.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15;
  }),
  address: z.object({
    street: z.string().trim().min(1).max(180),
    city: name,
    state: name,
    zipCode: z.string().trim().regex(/^\d{5}$/),
    country: z.literal("MX"),
  }),
});

export type CartLine = z.infer<typeof cartLineInput>;
export type CheckoutInput = z.infer<typeof checkoutInput>;
