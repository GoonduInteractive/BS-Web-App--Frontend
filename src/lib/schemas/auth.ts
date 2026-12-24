import { z } from "zod";

export const authUserSchema = z.object({
  id: z.string().min(1),
  firstName: z.string(),
  lastName: z.string(),
  email: z.email(),
  handle: z.string(),
  avatar: z.string().min(1),
});
