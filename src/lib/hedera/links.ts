export function safeNext(next: string | null, locale: string): string | null {
  if (!next || next.startsWith("//") || !next.startsWith(`/${locale}/`)) return null;
  return next;
}

export function connectHref(locale: string, next?: string | null): string {
  return `/${locale}/hedera/connect${next ? `?next=${encodeURIComponent(next)}` : ""}`;
}
