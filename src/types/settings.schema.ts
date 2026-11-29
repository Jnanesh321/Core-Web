import { z } from "zod";

const urlOrEmptySchema = z.union([
  z.string().trim().url("Must be a valid URL"),
  z.literal(""),
]);

export const siteSettingsUpdateSchema = z
  .object({
    contactEmail: z
      .string()
      .trim()
      .email("Must be a valid email address"),
    githubUrl: urlOrEmptySchema,
    linkedinUrl: urlOrEmptySchema,
    instagramUrl: urlOrEmptySchema,
    joinOpen: z.boolean(),
    leadershipName: z
      .string()
      .trim()
      .min(2, "Leadership name must be at least 2 characters")
      .max(100, "Leadership name must be at most 100 characters"),
    leadershipRole: z
      .string()
      .trim()
      .min(2, "Leadership role must be at least 2 characters")
      .max(100, "Leadership role must be at most 100 characters"),
    leadershipMessage: z
      .string()
      .trim()
      .min(10, "Leadership message must be at least 10 characters")
      .max(2000, "Leadership message must be at most 2000 characters"),
  })
  .partial()
  .strict();

export type SiteSettingsUpdateInput = z.infer<typeof siteSettingsUpdateSchema>;

export interface SiteSettingsData {
  contactEmail: string;
  githubUrl: string;
  linkedinUrl: string;
  instagramUrl: string;
  joinOpen: boolean;
  leadershipName: string;
  leadershipRole: string;
  leadershipMessage: string;
}
