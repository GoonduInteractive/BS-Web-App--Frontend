import type { Locale } from "@/lib/utils/locales";

export type LegalSection = {
  id: string;
  navLabel: string;
  heading: string;
  body: string;
};

export type LegalPage = {
  slug: string;
  locale: Locale;
  title: string;
  lastUpdated: string;
  sections: readonly LegalSection[];
};
