import { z } from "zod";

import { BAND_COLOURS } from "@/types/news";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || undefined);

export const articleFrontmatter = z.object({
  title: z.string().trim().min(1),
  excerpt: z.string().trim().min(1),
  published: z
    .union([z.string(), z.date()])
    .transform((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v))
    .pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}/, "published must be a date, YYYY-MM-DD")),
  tags: z.array(z.string().trim().min(1)).min(1),
  coverStyle: z.enum(["full", "torn"]).default("full"),
  coverFit: z.enum(["whole", "fill"]).default("whole"),
  image: z.string().trim().min(1),
  imageAlt: z.string().trim().min(1),
  band: z.enum(BAND_COLOURS).default("dusk"),
  volume: optionalText,
  coverTitle: optionalText,
  author: optionalText,
  bodyImage: optionalText,
});

export type ArticleFrontmatter = z.infer<typeof articleFrontmatter>;
