import { z } from "zod";

export const partnerFrontmatter = z.object({
  name: z.string().trim().min(1),
  logo: z.string().trim().min(1),
  url: z
    .string()
    .trim()
    .nullish()
    .transform((v) => v || undefined)
    .pipe(z.url().optional()),
  order: z.coerce.number().int().min(1).default(1),
  visible: z.boolean().default(true),
});

export type PartnerFrontmatter = z.infer<typeof partnerFrontmatter>;
