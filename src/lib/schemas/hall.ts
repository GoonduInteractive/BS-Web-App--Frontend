import { z } from "zod";

export const hallFrontmatter = z.object({
  handle: z.string().trim().min(1),
  season: z.coerce.number().int().min(1),
  tournament: z
    .string()
    .trim()
    .nullish()
    .transform((v) => v || undefined),
  portrait: z.string().trim().min(1),
  visible: z.boolean().default(true),
});

export type HallFrontmatter = z.infer<typeof hallFrontmatter>;
