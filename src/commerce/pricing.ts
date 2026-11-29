import { CommerceError } from "./http";
import type { CartLine } from "./inputs";
import type { Currency } from "./money";
import type { VariantOption } from "./variant-options";

export interface CatalogProduct {
  id: number;
  variantId?: number;
  isBase?: boolean;
  options?: VariantOption[];
  sku: string;
  title: string;
  active: boolean;
  priceMinor: number;
  available: number;
  sizes: string[];
  personalization: { standard: number; official: number } | null;
}

export interface PricingSettings {
  currency?: Currency;
  shippingMinor: number;
  freeThresholdMinor: number;
  productTaxBps: number;
  shippingTaxBps: number;
}

export function minorUnits(value: number | string) {
  const decimal = String(value);
  if (!/^\d+(?:\.\d+)?$/.test(decimal)) {
    throw new CommerceError(409, "invalid_price", "Hay un importe inválido en el catálogo.");
  }
  const [major, decimals = ""] = decimal.split(".");
  const minor = Number(major) * 100 + Number(decimals.padEnd(2, "0").slice(0, 2))
    + (Number(decimals[2] ?? 0) >= 5 ? 1 : 0);
  if (!Number.isSafeInteger(minor)) {
    throw new CommerceError(409, "invalid_price", "Hay un importe inválido en el catálogo.");
  }
  return minor;
}

function includedTax(gross: number, bps: number) {
  const divisor = BigInt(10_000 + bps);
  return Number((BigInt(gross) * BigInt(bps) + divisor / BigInt(2)) / divisor);
}

export function priceCheckout(items: CartLine[], products: CatalogProduct[], settings: PricingSettings) {
  const catalog = new Map(products.filter((product) => product.isBase !== false).map((product) => [product.id, product]));
  const variants = new Map(products.filter((product) => product.variantId).map((product) => [product.variantId, product]));
  const requested = new Map<number, number>();
  const lines = items.map((item) => {
    const product = item.variantId ? variants.get(item.variantId) : catalog.get(item.productId);
    if (!product?.active || product.id !== item.productId) {
      throw new CommerceError(409, "product_unavailable", "El producto o la variante ya no está disponible.");
    }

    const stockKey = product.variantId ?? product.id;
    const quantity = (requested.get(stockKey) ?? 0) + item.quantity;
    if (quantity > product.available) throw new CommerceError(409, "insufficient_stock", "No hay stock suficiente.");
    requested.set(stockKey, quantity);

    if (item.size && !product.sizes.includes(item.size)) {
      throw new CommerceError(400, "invalid_size", "La talla no está disponible.");
    }
    if (item.personalization && !product.personalization) {
      throw new CommerceError(400, "invalid_personalization", "El producto no admite personalización.");
    }

    const personalizationMinor = item.personalization ? product.personalization![item.personalization.type] : 0;
    const totalMinor = (product.priceMinor + personalizationMinor) * item.quantity;
    if (!Number.isSafeInteger(totalMinor) || totalMinor > 99_999_999) {
      throw new CommerceError(400, "invalid_total", "El importe supera el límite admitido.");
    }
    return {
      ...item, ...(product.variantId ? { variantId: product.variantId, isBase: product.isBase ?? true } : {}),
      ...(product.options?.length ? { options: product.options } : {}),
      sku: product.sku, title: product.title, priceMinor: product.priceMinor,
      personalizationMinor, totalMinor, taxMinor: includedTax(totalMinor, settings.productTaxBps),
    };
  });

  const subtotalMinor = lines.reduce((sum, line) => sum + line.totalMinor, 0);
  const shippingMinor = settings.freeThresholdMinor > 0 && subtotalMinor >= settings.freeThresholdMinor
    ? 0 : settings.shippingMinor;
  const totalMinor = subtotalMinor + shippingMinor;
  if (!Number.isSafeInteger(totalMinor) || totalMinor < 1 || totalMinor > 99_999_999) {
    throw new CommerceError(400, "invalid_total", "El importe está fuera del límite admitido.");
  }

  const shippingTaxMinor = includedTax(shippingMinor, settings.shippingTaxBps);
  return {
    currency: settings.currency ?? "MXN", lines, subtotalMinor, shippingMinor, shippingTaxMinor, totalMinor,
    taxMinor: lines.reduce((sum, line) => sum + line.taxMinor, shippingTaxMinor),
    productTaxBps: settings.productTaxBps, shippingTaxBps: settings.shippingTaxBps,
  };
}

export type CheckoutQuote = ReturnType<typeof priceCheckout>;
