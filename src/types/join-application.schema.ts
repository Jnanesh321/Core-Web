import { ApplicationStatus } from "@prisma/client";
import { z } from "zod";

const optionalUrlSchema = z
  .union([z.string().trim().url("Must be a valid URL"), z.literal("")])
  .optional();

export const submitJoinApplicationSchema = z
  .object({
    statement: z
      .string()
      .trim()
      .min(15, "Statement must be at least 15 characters")
      .max(2000, "Statement must be at most 2000 characters"),
    whyJoin: z
      .string()
      .trim()
      .min(15, "Motivation must be at least 15 characters")
      .max(2000, "Motivation must be at most 2000 characters"),
    portfolioUrl: optionalUrlSchema,
  })
  .strict();

export type SubmitJoinApplicationInput = z.infer<
  typeof submitJoinApplicationSchema
>;

export const adminJoinApplicationsQuerySchema = z.object({
  status: z.nativeEnum(ApplicationStatus).optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type AdminJoinApplicationsQueryInput = z.infer<
  typeof adminJoinApplicationsQuerySchema
>;

export const reviewJoinApplicationSchema = z
  .object({
    decision: z.enum([ApplicationStatus.APPROVED, ApplicationStatus.REJECTED]),
    reviewNotes: z
      .string()
      .trim()
      .max(500, "Review notes must be at most 500 characters")
      .optional(),
  })
  .strict();

export type ReviewJoinApplicationInput = z.infer<
  typeof reviewJoinApplicationSchema
>;
