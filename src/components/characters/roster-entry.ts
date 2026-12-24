import type { RosterEntry } from "@/components/characters/CharacterModal";
import { characterHref, figureClass, portraitFraming } from "@/lib/characters";
import type { Character } from "@/types/character";

export function rosterEntry(character: Character, locale: string): RosterEntry {
  return {
    name: character.name,
    role: character.role,
    alt: character.alt,
    image: character.image,
    portraitClass: portraitFraming(character.image),
    figureClass: figureClass(character.image),
    bio: character.bio.length ? [...character.bio] : undefined,
    href: characterHref(locale, character.slug),
  };
}
