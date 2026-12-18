import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import { formatPrice } from "@/lib/utils/price";
import type { FiatPrice, WalletLink } from "@/types/hedera";

/** "1,234.5 HBAR": two places at most, grouped as the rest of the site groups numbers. */
export function formatHbar(amount: number, messages: Messages): string {
  const grouped = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(amount);
  return messages.hedera.hbar.replace("{amount}", grouped);
}

/** What was paid on NOWPayments' page, to the last place it counts: "28.853104 HBAR". */
export function formatCrypto(amount: number, currency: string, messages: Messages): string {
  const grouped = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 8 }).format(amount);
  return currency === "HBAR" ? messages.hedera.hbar.replace("{amount}", grouped) : `${grouped} ${currency}`;
}

/** A store price in its own currency: "₦4,500" or "$25". */
export function formatFiat(price: FiatPrice, locale: Locale, messages: Messages): string {
  if (price.currency === "NGN") return formatPrice(price.amount, locale, messages.merch.price);
  const grouped = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(price.amount);
  return messages.hedera.usd.replace("{amount}", grouped);
}

/** "HashPack" or "Magic": a linked wallet's provider, by name; any other wallet the backend linked, generically. */
export function walletName(provider: WalletLink["provider"], messages: Messages): string {
  return provider === "other" ? messages.hedera.connect.otherWallet : messages.hedera.connect.providers[provider].name;
}

/** "18 Nov 2026". */
export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

/** "18 Nov 2026, 14:05". */
export function formatMoment(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
