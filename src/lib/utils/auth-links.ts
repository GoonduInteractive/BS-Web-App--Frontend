export function afterAuthHref(locale: string, next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return `/${locale}/the-game`;
}

const AUTH_PAGE = /^\/[^/]+\/(sign-in|sign-up|forgot-password|reset-password|confirm-email|verify-email)(\/|$)/;

type TabHistory = { currentEntry: { index: number } | null; entries(): { url: string | null }[] };

export function closeAuthHref(locale: string): string {
  const home = afterAuthHref(locale, null);
  const { navigation } = window as Window & { navigation?: TabHistory };
  if (!navigation?.currentEntry) return home;
  for (const entry of navigation.entries().slice(0, navigation.currentEntry.index).reverse()) {
    if (!entry.url) continue;
    const { pathname, search, hash } = new URL(entry.url);
    if (!AUTH_PAGE.test(pathname)) return pathname + search + hash;
  }
  return home;
}

export function authHref(locale: string, route: string, next?: string | null): string {
  const base = `/${locale}/${route}`;
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}
