import { cache } from "react";

import { readEntries, type Entry } from "@/lib/content";
import { characterFrontmatter, type CharacterFrontmatter } from "@/lib/schemas/character";
import { DEFAULT_LOCALE, type Locale } from "@/lib/utils/locales";
import { splitBlocks } from "@/lib/utils/markdown";
import { CHARACTER_GROUPS, type Character } from "@/types/character";

const COLLECTION = "characters";

export class CharacterNotFoundError extends Error {
  constructor(slug: string) {
    super(`No character for slug "${slug}"`);
    this.name = "CharacterNotFoundError";
  }
}

const paragraphs = (text: string | undefined): readonly string[] => (text ? splitBlocks(text) : []);

const showsAbilities = (data: CharacterFrontmatter): boolean =>
  data.abilitiesSection ? data.abilitiesSection === "show" : (data.showAbilities ?? true);

function abilityImage(locale: Locale, slug: string, at: number, own: string | undefined, portrait: string): string {
  if (own) return own;
  if (locale !== DEFAULT_LOCALE) {
    const en = readList(DEFAULT_LOCALE).find((c) => c.slug === slug)?.abilities[at]?.image;
    if (en) return en;
  }
  return portrait;
}

function toCharacter(locale: Locale, { slug, data }: Entry<CharacterFrontmatter>): Character {
  return {
    slug,
    locale,
    name: data.name,
    role: data.role,
    group: data.group,
    order: data.order,
    image: data.image,
    alt: data.alt,
    bio: paragraphs(data.bio),
    weapon: data.weapon,
    chi: data.chi,
    intro: paragraphs(data.intro),
    lore: paragraphs(data.lore),
    abilities: showsAbilities(data)
      ? data.abilities.map((a, i) => ({ ...a, image: abilityImage(locale, slug, i, a.image, data.image) }))
      : [],
    variants: data.variants,
    gallery: data.gallery.length ? data.gallery : [data.image],
  };
}

const readList = cache((locale: Locale): readonly Character[] =>
  readEntries(COLLECTION, locale, characterFrontmatter)
    .filter((entry) => entry.data.visible)
    .map((entry) => toCharacter(locale, entry))
    .sort(
      (a, b) =>
        CHARACTER_GROUPS.indexOf(a.group) - CHARACTER_GROUPS.indexOf(b.group) ||
        a.order - b.order ||
        a.name.localeCompare(b.name),
    ),
);

export async function getCharacters(locale: Locale): Promise<readonly Character[]> {
  return readList(locale);
}

export function getCharacterSlugs(): readonly string[] {
  return readList(DEFAULT_LOCALE).map((c) => c.slug);
}

export async function getCharacter(locale: Locale, slug: string): Promise<Character> {
  const character = readList(locale).find((c) => c.slug === slug);
  if (!character) throw new CharacterNotFoundError(slug);
  return character;
}

export async function getAdjacentCharacters(
  locale: Locale,
  slug: string,
): Promise<{ prev: Character; next: Character } | null> {
  const list = readList(locale);
  const at = list.findIndex((c) => c.slug === slug);
  if (at === -1 || list.length < 2) return null;
  return {
    prev: list[(at - 1 + list.length) % list.length],
    next: list[(at + 1) % list.length],
  };
}

export async function getOtherCharacters(locale: Locale, slug: string): Promise<readonly Character[]> {
  return readList(locale).filter((c) => c.slug !== slug);
}
