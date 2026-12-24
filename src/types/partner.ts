import type { Locale } from "@/lib/utils/locales";

export type Partner = {
  slug: string;
  locale: Locale;
  name: string;
  logo: string;
  url?: string;
  order: number;
};
