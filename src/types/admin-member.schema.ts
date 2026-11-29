import { MembershipStatus, RoleName } from "@prisma/client";
import { z } from "zod";

export const adminMemberQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  role: z.nativeEnum(RoleName).optional(),
  status: z.nativeEnum(MembershipStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type AdminMemberQueryInput = z.infer<typeof adminMemberQuerySchema>;

export const updateMemberRolesSchema = z
  .object({
    roles: z
      .array(z.string().trim().min(1, "Role name cannot be empty"))
      .min(1, "At least one role is required")
      .transform((roles) => Array.from(new Set(roles))),
  })
  .strict();

export type UpdateMemberRolesInput = z.infer<typeof updateMemberRolesSchema>;

export interface AdminMemberListItem {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  roles: RoleName[];
  member: {
    id: string;
    username: string;
    displayName: string;
    department: string;
    batchYear: number;
    membershipStatus: MembershipStatus;
    joinedAt: Date | null;
  } | null;
  studentProfile: {
    usn: string;
    department: string;
    year: number;
  } | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminMembersListResult {
  items: AdminMemberListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UpdateMemberRolesResult {
  id: string;
  name: string | null;
  email: string | null;
  roles: RoleName[];
  member: {
    id: string;
    username: string;
    displayName: string;
    membershipStatus: MembershipStatus;
  } | null;
}
