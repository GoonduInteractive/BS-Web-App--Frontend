import { cache } from "react";
import { z } from "zod";

import { readEntries } from "@/lib/content";
import type { Locale } from "@/lib/utils/locales";

const COLLECTION = "categories";

const category = z.object({ name: z.string().trim().min(1) });

export const categoryNames = cache(
  (locale: Locale): ReadonlyMap<string, string> => new Map(readEntries(COLLECTION, locale, category).map((e) => [e.slug, e.data.name])),
);

export function categoryName(names: ReadonlyMap<string, string>, slug: string): string {
  return names.get(slug) ?? slug.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase());
}
