import type { Locale } from "@/lib/utils/locales";
import type { Messages } from "@/lib/utils/messages";
import { formatPrice } from "@/lib/utils/price";
import type { FiatPrice, WalletLink } from "@/types/hedera";

export function formatHbar(amount: number, messages: Messages): string {
  const grouped = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(amount);
  return messages.hedera.hbar.replace("{amount}", grouped);
}

export function formatCrypto(amount: number, currency: string, messages: Messages): string {
  const grouped = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 8 }).format(amount);
  return currency === "HBAR" ? messages.hedera.hbar.replace("{amount}", grouped) : `${grouped} ${currency}`;
}

export function formatFiat(price: FiatPrice, locale: Locale, messages: Messages): string {
  if (price.currency === "NGN") return formatPrice(price.amount, locale, messages.merch.price);
  const grouped = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 }).format(price.amount);
  return messages.hedera.usd.replace("{amount}", grouped);
}

export function walletName(provider: WalletLink["provider"], messages: Messages): string {
  return provider === "other" ? messages.hedera.connect.otherWallet : messages.hedera.connect.providers[provider].name;
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

export function formatMoment(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
