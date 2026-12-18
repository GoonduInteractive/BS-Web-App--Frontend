/**
 * Where to send someone once they are signed in: the `next` they arrived with,
 * if it is a path on this site, else The Game. A `next` that is a full URL or
 * `//host` is refused, so the sign-in page cannot be used to bounce a visitor
 * to someone else's site.
 */
export function afterAuthHref(locale: string, next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return `/${locale}/the-game`;
}

/** Sign In, Create Account and the steps between them. */
const AUTH_PAGE = /^\/[^/]+\/(sign-in|sign-up|forgot-password|reset-password|confirm-email|verify-email)(\/|$)/;

/** The part of the browser's Navigation API read here; TypeScript's DOM types don't have it yet. */
type TabHistory = { currentEntry: { index: number } | null; entries(): { url: string | null }[] };

/**
 * Where closing an auth page goes: the last page of this site, in this tab,
 * that wasn't one of them, else The Game (where the logo goes). Read from the
 * browser's history, not from `next`: `next` can be a page that needs an
 * account, which would send the visitor straight back here, while such a page
 * replaces itself with Sign In and so leaves no history. A browser without the
 * Navigation API gets The Game. Browser only.
 */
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

/** An auth route, carrying `next` along when there is one. */
export function authHref(locale: string, route: string, next?: string | null): string {
  const base = `/${locale}/${route}`;
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}
