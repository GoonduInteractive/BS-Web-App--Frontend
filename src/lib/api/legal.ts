import { cache } from "react";

import { readEntry } from "@/lib/content";
import { legalFrontmatter } from "@/lib/schemas/legal";
import type { Locale } from "@/lib/utils/locales";
import type { LegalPage } from "@/types/legal";

const COLLECTION = "legal";

export class LegalPageNotFoundError extends Error {
  constructor(slug: string) {
    super(`No legal page for slug "${slug}"`);
    this.name = "LegalPageNotFoundError";
  }
}

function anchor(navLabel: string): string {
  return navLabel
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const read = cache((locale: Locale, slug: string): LegalPage | null => {
  const entry = readEntry(COLLECTION, locale, slug, legalFrontmatter);
  if (!entry) return null;
  const { data } = entry;

  return {
    slug,
    locale,
    title: data.title,
    lastUpdated: data.lastUpdated,
    sections: data.sections.map((section) => ({
      id: anchor(section.navLabel),
      navLabel: section.navLabel,
      heading: section.heading,
      body: section.body,
    })),
  };
});

export async function getLegalPage(locale: Locale, slug: string): Promise<LegalPage> {
  const page = read(locale, slug);
  if (!page) throw new LegalPageNotFoundError(slug);
  return page;
}
