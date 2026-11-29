import { z } from "zod";

export const registerEventSchema = z.object({
  answers: z.record(z.unknown()).optional().default({}),
  team: z
    .object({
      name: z.string().trim().min(2, "Team name must be at least 2 characters"),
      memberEmails: z
        .array(z.string().trim().email("Invalid member email"))
        .max(10, "Maximum 10 team members allowed")
        .default([]),
    })
    .optional(),
});

export type RegisterEventInput = z.infer<typeof registerEventSchema>;
