import { z } from "zod";

import { TEAM_GROUPS } from "@/types/team";

export const teamFrontmatter = z.object({
  name: z.string().trim().min(1),
  role: z.string().trim().min(1),
  bio: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined),
  portraitAlt: z.string().trim().min(1),
  image: z.string().trim().min(1),
  group: z.enum(TEAM_GROUPS).default("core"),
  order: z.coerce.number().int().min(1).default(1),
  visible: z.boolean().default(true),
});

export type TeamFrontmatter = z.infer<typeof teamFrontmatter>;
