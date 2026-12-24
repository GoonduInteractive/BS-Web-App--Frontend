import { z } from "zod";

export const legalFrontmatter = z.object({
  title: z.string().trim().min(1),
  lastUpdated: z.string().trim().min(1),
  order: z.coerce.number().int().min(1).default(1),
  sections: z
    .array(
      z.object({
        navLabel: z.string().trim().min(1),
        heading: z.string().trim().min(1),
        body: z.string().trim().min(1),
      }),
    )
    .min(1),
});

export type LegalFrontmatter = z.infer<typeof legalFrontmatter>;
