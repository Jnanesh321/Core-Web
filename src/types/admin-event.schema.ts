import { z } from "zod";
import { EventStatus } from "@prisma/client";

export const scheduleItemSchema = z
  .object({
    title: z.string().trim().min(1, "Schedule item title is required"),
    description: z.string().trim().optional(),
    startTime: z.string().datetime("Start time must be a valid ISO string"),
    endTime: z.string().datetime("End time must be a valid ISO string"),
    speaker: z.string().trim().optional(),
    room: z.string().trim().optional(),
  })
  .refine(
    (data) => new Date(data.endTime) > new Date(data.startTime),
    {
      message: "Schedule item endTime must be after startTime",
      path: ["endTime"],
    }
  );

export const eventRuleSchema = z.object({
  rule: z.string().trim().min(1, "Rule description is required"),
  order: z.number().int().default(0),
});

export const createAdminEventSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters"),
    slug: z
      .string()
      .trim()
      .min(2, "Slug must be at least 2 characters")
      .regex(/^[a-z0-9-]+$/, "Slug must only contain lowercase letters, numbers, and hyphens"),
    tagLine: z.string().trim().optional(),
    description: z.string().trim().optional(),
    location: z.string().trim().optional(),
    isOnline: z.boolean().default(false),
    startAt: z.string().datetime("startAt must be a valid ISO date string"),
    endAt: z.string().datetime("endAt must be a valid ISO date string"),
    registrationDeadline: z
      .string()
      .datetime("registrationDeadline must be a valid ISO date string")
      .optional()
      .nullable(),
    capacity: z
      .number()
      .int("Capacity must be an integer")
      .positive("Capacity must be positive")
      .optional()
      .nullable(),
    bannerUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
    eligibility: z.string().trim().optional().nullable(),
    schedule: z.array(scheduleItemSchema).optional(),
    rules: z.array(eventRuleSchema).optional(),
  })
  .refine(
    (data) => new Date(data.endAt) > new Date(data.startAt),
    {
      message: "endAt must be strictly after startAt",
      path: ["endAt"],
    }
  )
  .refine(
    (data) => {
      if (!data.registrationDeadline) return true;
      return new Date(data.registrationDeadline) <= new Date(data.endAt);
    },
    {
      message: "registrationDeadline cannot be after endAt",
      path: ["registrationDeadline"],
    }
  );

export type CreateAdminEventInput = z.infer<typeof createAdminEventSchema>;

export const updateAdminEventSchema = z
  .object({
    title: z.string().trim().min(2).optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    tagLine: z.string().trim().optional().nullable(),
    description: z.string().trim().optional().nullable(),
    location: z.string().trim().optional().nullable(),
    isOnline: z.boolean().optional(),
    startAt: z.string().datetime().optional(),
    endAt: z.string().datetime().optional(),
    registrationDeadline: z.string().datetime().optional().nullable(),
    capacity: z.number().int().positive().optional().nullable(),
    bannerUrl: z.string().trim().url().optional().nullable().or(z.literal("")),
    eligibility: z.string().trim().optional().nullable(),
    schedule: z.array(scheduleItemSchema).optional(),
    rules: z.array(eventRuleSchema).optional(),
  })
  .refine(
    (data) => {
      if (data.startAt && data.endAt) {
        return new Date(data.endAt) > new Date(data.startAt);
      }
      return true;
    },
    {
      message: "endAt must be strictly after startAt",
      path: ["endAt"],
    }
  )
  .refine(
    (data) => {
      if (data.registrationDeadline && data.endAt) {
        return new Date(data.registrationDeadline) <= new Date(data.endAt);
      }
      return true;
    },
    {
      message: "registrationDeadline cannot be after endAt",
      path: ["registrationDeadline"],
    }
  );

export type UpdateAdminEventInput = z.infer<typeof updateAdminEventSchema>;

export const updateEventStatusSchema = z.object({
  status: z.nativeEnum(EventStatus),
});

export type UpdateEventStatusInput = z.infer<typeof updateEventStatusSchema>;
