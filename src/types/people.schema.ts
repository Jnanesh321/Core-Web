import { z } from "zod";
import { MembershipStatus } from "@prisma/client";

export const peopleQuerySchema = z.object({
  search: z.string().trim().optional(),
  skill: z.string().trim().optional(),
  year: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : undefined))
    .pipe(z.number().int().positive().optional()),
  status: z
    .enum([MembershipStatus.ACTIVE, MembershipStatus.ALUMNI])
    .optional(),
  cursor: z.string().optional(),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20))
    .pipe(
      z
        .number({ invalid_type_error: "Limit must be a number" })
        .int("Limit must be an integer")
        .min(1, "Limit must be at least 1")
        .max(50, "Limit cannot exceed 50")
    ),
});

export type PeopleQuery = z.infer<typeof peopleQuerySchema>;

export interface PublicMemberSummary {
  id: string;
  username: string;
  name: string;
  photoUrl: string | null;
  title: string | null;
  batch: number;
  skills: string[];
  projectCount: number;
}

export interface PublicMemberDetail extends PublicMemberSummary {
  bio: string | null;
  department: string;
  status: MembershipStatus;
  email?: string | null;
  links: Array<{
    title: string;
    url: string;
    icon: string | null;
  }>;
  projects: Array<{
    id: string;
    title: string;
    slug: string;
    role: string | null;
    isLead: boolean;
  }>;
  achievements: Array<{
    id: string;
    title: string;
    slug: string;
    description: string | null;
    date: Date | null;
  }>;
  events?: Array<{
    id: string;
    title: string;
    slug: string;
    status: string;
  }>;
}
