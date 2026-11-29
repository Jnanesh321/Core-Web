import { z } from "zod";
import { ApplicationStatus } from "@prisma/client";

export const membershipApplicationSchema = z.object({
  usn: z
    .string()
    .trim()
    .min(3, "USN must be at least 3 characters")
    .max(20, "USN cannot exceed 20 characters")
    .regex(/^[0-9A-Za-z]+$/, "USN must be alphanumeric")
    .transform((val) => val.toUpperCase()),
  department: z.string().trim().min(2, "Department is required"),
  year: z
    .number({ invalid_type_error: "Year must be a number" })
    .int("Year must be an integer")
    .min(1, "Year must be between 1 and 4")
    .max(4, "Year must be between 1 and 4"),
  interests: z.array(z.string().trim()).max(10, "Maximum 10 interests allowed"),
  skills: z.array(z.string().trim()).optional().default([]),
  githubUrl: z
    .string()
    .trim()
    .url("GitHub URL must be a valid URL")
    .optional()
    .or(z.literal("")),
  motivation: z
    .string()
    .trim()
    .min(1, "Motivation is required")
    .max(600, "Motivation cannot exceed 600 characters"),
});

export type MembershipApplicationInput = z.infer<typeof membershipApplicationSchema>;

export const adminDecisionSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT", "MORE_INFO"]),
  note: z.string().trim().optional(),
});

export type AdminDecisionInput = z.infer<typeof adminDecisionSchema>;

export const adminApplicationsQuerySchema = z.object({
  status: z.nativeEnum(ApplicationStatus).optional(),
  cursor: z.string().optional(),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20))
    .pipe(z.number().int().min(1).max(100)),
});

export type AdminApplicationsQuery = z.infer<typeof adminApplicationsQuerySchema>;
