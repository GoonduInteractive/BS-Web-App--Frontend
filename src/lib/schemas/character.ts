import { z } from "zod";

import { CHARACTER_GROUPS } from "@/types/character";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || undefined);

const ability = z.object({ name: z.string().trim().min(1), text: z.string().trim().default("") });

const coreAbility = ability.extend({ image: optionalText });

export const characterFrontmatter = z.object({
  name: z.string().trim().min(1),
  role: optionalText,
  group: z.enum(CHARACTER_GROUPS).default("champions"),
  visible: z.boolean().default(true),
  order: z.coerce.number().int().min(1).default(1),
  image: z.string().trim().min(1),
  alt: z.string().trim().min(1),
  bio: optionalText,
  weapon: optionalText,
  chi: optionalText,
  intro: optionalText,
  lore: optionalText,
  abilities: z.array(coreAbility).default([]),
  abilitiesSection: z.enum(["show", "hide"]).optional(),
  showAbilities: z.boolean().optional(),
  variants: z.array(ability).default([]),
  gallery: z.array(z.string().trim().min(1)).default([]),
});

export type CharacterFrontmatter = z.infer<typeof characterFrontmatter>;
