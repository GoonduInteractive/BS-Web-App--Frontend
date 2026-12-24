import type { MetadataRoute } from "next";

import { orOnRequest } from "@/lib/api/build";
import { getShelf } from "@/lib/api/hedera";
import { getComics, getProducts } from "@/lib/api/merch";
import { getCharacters } from "@/lib/api/characters";
import { getArticles } from "@/lib/api/news";
import { getTournamentSlugs } from "@/lib/api/tournaments";
import { GATES } from "@/lib/gates";
import { hiddenSectionOf } from "@/lib/hidden-sections";
import { localePath, SITE_URL } from "@/lib/seo";
import { DEFAULT_LOCALE, LOCALES } from "@/lib/utils/locales";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, characters, products, comics, tournaments, shelf] = await orOnRequest("sitemap", () => Promise.all([
    getArticles(DEFAULT_LOCALE),
    getCharacters(DEFAULT_LOCALE),
    getProducts(),
    getComics(),
    getTournamentSlugs(),
    getShelf(),
  ]));

  const paths: { path: string; priority: number; lastModified?: string }[] = [
    { path: "/", priority: 1 },
    ...GATES.map((gate) => ({ path: `/${gate.slug}`, priority: 0.9 })),
    { path: "/about", priority: 0.7 },
    { path: "/terms", priority: 0.3 },
    { path: "/privacy", priority: 0.3 },
    { path: "/news", priority: 0.8 },
    { path: "/comics", priority: 0.7 },
    { path: "/merch", priority: 0.7 },
    ...characters.map((c) => ({ path: `/characters/${c.slug}`, priority: 0.8 })),
    ...articles.map((a) => ({ path: `/news/${a.slug}`, priority: 0.6, lastModified: a.published })),
    ...comics.map((c) => ({ path: `/merch/comics/${c.slug}`, priority: 0.5 })),
    ...products.map((p) => ({ path: `/merch/${p.slug}`, priority: 0.5 })),
    ...tournaments.map((slug) => ({ path: `/tournament/${slug}`, priority: 0.7 })),
    { path: "/hedera", priority: 0.6 },
    { path: "/hedera/store", priority: 0.6 },
    ...shelf.assets.map((a) => ({ path: `/hedera/store/${a.id}`, priority: 0.4 })),
    ...shelf.bundles.map((b) => ({ path: `/hedera/store/bundles/${b.id}`, priority: 0.4 })),
  ];

  const absolute = (p: string) => new URL(p, SITE_URL).toString();

  return paths.filter(({ path }) => hiddenSectionOf(path) === null).flatMap(({ path, priority, lastModified }) =>
    LOCALES.map((locale) => ({
      url: absolute(localePath(locale, path)),
      priority,
      lastModified: lastModified ? new Date(lastModified) : undefined,
      alternates: {
        languages: Object.fromEntries(LOCALES.map((l) => [l, absolute(localePath(l, path))])),
      },
    })),
  );
}
