import type { Locale } from "@/lib/utils/locales";

export const TEAM_GROUPS = ["core", "contributors"] as const;
export type TeamGroup = (typeof TEAM_GROUPS)[number];

export type TeamMember = {
  slug: string;
  locale: Locale;
  name: string;
  role: string;
  bio?: string;
  image: string;
  portraitAlt: string;
  group: TeamGroup;
  order: number;
};
