import { z } from "zod";

export const variantOptions = z.array(z.object({
  name: z.string().trim().min(1).max(50).regex(/^[^\p{Cc}]+$/u),
  value: z.string().trim().min(1).max(80).regex(/^[^\p{Cc}]+$/u),
})).max(8).refine((options) =>
  new Set(options.map(({ name }) => name.normalize("NFKC").toLowerCase())).size === options.length,
);

export type VariantOption = z.infer<typeof variantOptions>[number];

export function optionSignature(options: unknown) {
  return JSON.stringify(variantOptions.parse(options).map(({ name, value }) => [
    name.normalize("NFKC").toLowerCase(), value.normalize("NFKC").toLowerCase(),
  ]).sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1));
}
