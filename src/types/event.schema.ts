import { EventStatus } from "@prisma/client";
import { z } from "zod";

export const publicEventsQuerySchema = z.object({
  timeframe: z.enum(["upcoming", "past", "all"]).default("upcoming"),
  status: z.nativeEnum(EventStatus).optional(),
  seriesSlug: z.string().trim().max(80).optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type PublicEventsQueryInput = z.infer<typeof publicEventsQuerySchema>;

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const eventBaseObject = z.object({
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
  tagLine: z.string().trim().max(200).optional(),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(10000),
  location: z.string().trim().min(2).max(200).optional(),
  isOnline: z.boolean().default(false),
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
  registrationDeadline: z.coerce.date().nullable().optional(),
  capacity: z.number().int().positive().max(10000).nullable().optional(),
  coverMediaId: z.string().trim().min(1).max(64).nullable().optional(),
  bannerUrl: z.string().trim().max(500).nullable().optional(),
  status: z.nativeEnum(EventStatus).default(EventStatus.DRAFT),
  eligibility: z.string().trim().max(200).optional(),
  seriesId: z.string().trim().min(1).max(64).nullable().optional(),
});

export const createEventSchema = eventBaseObject
  .strict()
  .refine((data) => data.endAt > data.startAt, {
    message: "endAt must be after startAt",
    path: ["endAt"],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = eventBaseObject
  .partial()
  .strict()
  .refine(
    (data) => {
      if (data.startAt && data.endAt) {
        return data.endAt > data.startAt;
      }
      return true;
    },
    {
      message: "endAt must be after startAt",
      path: ["endAt"],
    }
  );

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const registerForEventSchema = z
  .object({
    notes: z.string().trim().max(500).optional(),
    customAnswers: z
      .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
      .optional(),
  })
  .strict();

export type RegisterForEventInput = z.infer<typeof registerForEventSchema>;
