import type { Locale } from "./locales";

export function formatPrice(amount: number, locale: Locale, pattern: string): string {
  const grouped = new Intl.NumberFormat(locale === "ig" ? "en-NG" : "en-NG").format(amount);
  return pattern.replace("{amount}", grouped);
}
