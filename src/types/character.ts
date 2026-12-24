import type { Locale } from "@/lib/utils/locales";

export const CHARACTER_GROUPS = ["champions", "gods", "legends"] as const;
export type CharacterGroup = (typeof CHARACTER_GROUPS)[number];

export type Ability = { name: string; text: string };

export type CoreAbility = Ability & { image: string };

export type Character = {
  slug: string;
  locale: Locale;
  name: string;
  role?: string;
  group: CharacterGroup;
  order: number;
  image: string;
  alt: string;
  bio: readonly string[];
  weapon?: string;
  chi?: string;
  intro: readonly string[];
  lore: readonly string[];
  abilities: readonly CoreAbility[];
  variants: readonly Ability[];
  gallery: readonly string[];
};
