export const currencies = ["MXN", "USD", "JPY"] as const;
export type Currency = typeof currencies[number];

export function currencyDigits(currency: Currency) {
  return currency === "JPY" ? 0 : 2;
}

export function toMinor(value: number | string, currency: Currency) {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(String(value));
  const digits = currencyDigits(currency);
  const fraction = (match?.[2] ?? "").replace(/0+$/, "");
  if (!match || fraction.length > digits) throw new RangeError("Invalid monetary precision");
  const minor = Number(match[1]) * 10 ** digits + Number(fraction.padEnd(digits, "0"));
  if (!Number.isSafeInteger(minor) || minor > 99_999_999) throw new RangeError("Invalid monetary amount");
  return minor;
}

export function minorToMajor(amount: number, currency: Currency) {
  return amount / 10 ** currencyDigits(currency);
}

export function formatMoney(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "code" }).format(amount);
}
