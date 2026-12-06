
import { z } from "zod";

export const achievementFilterSchema = z.object({
  type: z.string().trim().optional(),
  level: z.string().trim().optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  cursor: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type AchievementFilter = z.infer<
  typeof achievementFilterSchema
>;
