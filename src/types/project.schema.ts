import { ApprovalStatus, ProjectStatus } from "@prisma/client";
import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const optionalUrlSchema = z
  .union([z.string().trim().url("Must be a valid URL"), z.literal("")])
  .nullable()
  .optional();

export const publicProjectsQuerySchema = z.object({
  status: z.nativeEnum(ProjectStatus).optional(),
  category: z.string().trim().max(60).optional(),
  featured: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type PublicProjectsQueryInput = z.infer<typeof publicProjectsQuerySchema>;

const projectBaseObject = z.object({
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
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters")
    .max(300),
  fullDescription: z.string().trim().max(10000).nullable().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.IDEA),
  approvalStatus: z.nativeEnum(ApprovalStatus).default(ApprovalStatus.DRAFT),
  featured: z.boolean().default(false),
  githubUrl: optionalUrlSchema,
  deploymentUrl: optionalUrlSchema,
  coverMediaId: z.string().trim().min(1).max(64).nullable().optional(),
  bannerUrl: optionalUrlSchema,
  technologies: z
    .array(z.string().trim().min(1).max(50))
    .max(20)
    .optional(),
  contributorMemberIds: z
    .array(z.string().trim().min(1).max(64))
    .max(30)
    .optional(),
});

export const createProjectSchema = projectBaseObject.strict();
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = projectBaseObject.partial().strict();
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
