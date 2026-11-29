import { AnnouncementPriority } from "@prisma/client";
import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const publicAnnouncementsQuerySchema = z.object({
  pinned: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  priority: z.nativeEnum(AnnouncementPriority).optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type PublicAnnouncementsQueryInput = z.infer<
  typeof publicAnnouncementsQuerySchema
>;

const announcementBaseObject = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(160, "Title must be at most 160 characters"),
  slug: z
    .string()
    .trim()
    .regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens")
    .max(120)
    .optional(),
  content: z
    .string()
    .trim()
    .min(10, "Content must be at least 10 characters")
    .max(10000),
  priority: z.nativeEnum(AnnouncementPriority).default(AnnouncementPriority.NORMAL),
  published: z.boolean().default(false),
  publishedAt: z.coerce.date().nullable().optional(),
  eventId: z.string().trim().min(1).max(64).nullable().optional(),
});

export const createAnnouncementSchema = announcementBaseObject.strict();
export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;

export const updateAnnouncementSchema = announcementBaseObject.partial().strict();
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
