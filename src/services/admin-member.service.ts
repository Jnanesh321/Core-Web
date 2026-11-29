import { Prisma, RoleName } from "@prisma/client";
import { ForbiddenError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeForAudit } from "@/services/audit.service";
import { AuthUser } from "@/types/auth.schema";
import {
  AdminMemberQueryInput,
  AdminMembersListResult,
  UpdateMemberRolesResult,
} from "@/types/admin-member.schema";

export class MemberNotFoundError extends Error {
  constructor(message = "Target user not found") {
    super(message);
    this.name = "MemberNotFoundError";
  }
}

export class InvalidRoleError extends Error {
  constructor(message = "One or more requested roles are invalid") {
    super(message);
    this.name = "InvalidRoleError";
  }
}

export class LastSuperAdminError extends Error {
  constructor(
    message = "Cannot revoke SUPER_ADMIN from the last remaining SUPER_ADMIN"
  ) {
    super(message);
    this.name = "LastSuperAdminError";
  }
}

const VALID_ROLE_NAMES = new Set<string>(Object.values(RoleName));

/**
 * Lists paginated users/members with their roles, member profile, and student profile
 * for admin management. Never exposes password hashes, tokens, or auth secrets.
 */
export async function listAdminMembers(
  query: AdminMemberQueryInput
): Promise<AdminMembersListResult> {
  const { search, role, status, page, limit } = query;

  const where: Prisma.UserWhereInput = {};

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { member: { displayName: { contains: search, mode: "insensitive" } } },
      { member: { username: { contains: search, mode: "insensitive" } } },
      { studentProfile: { usn: { contains: search, mode: "insensitive" } } },
    ];
  }

  if (role) {
    where.roles = {
      some: {
        role: {
          name: role,
        },
      },
    };
  }

  if (status) {
    where.member = {
      membershipStatus: status,
    };
  }

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true,
        updatedAt: true,
        roles: {
          select: {
            role: {
              select: {
                name: true,
              },
            },
          },
        },
        member: {
          select: {
            id: true,
            username: true,
            displayName: true,
            department: true,
            batchYear: true,
            membershipStatus: true,
            joinedAt: true,
          },
        },
        studentProfile: {
          select: {
            usn: true,
            department: true,
            year: true,
          },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const items = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    roles: u.roles.map((r) => r.role.name),
    member: u.member,
    studentProfile: u.studentProfile,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  }));

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Replaces/syncs RBAC role assignments for a target user inside an atomic transaction
 * with privilege-escalation and last-SUPER_ADMIN safeguards, and logs an AuditLog entry.
 */
export async function updateMemberRoles(
  targetUserId: string,
  newRoleNames: string[],
  actor: AuthUser,
  meta?: { ip?: string; userAgent?: string }
): Promise<UpdateMemberRolesResult> {
  const unknownNames = newRoleNames.filter((r) => !VALID_ROLE_NAMES.has(r));
  if (unknownNames.length > 0) {
    throw new InvalidRoleError(
      `Unknown role name(s): ${unknownNames.join(", ")}`
    );
  }

  const requestedEnumNames = newRoleNames as RoleName[];

  return prisma.$transaction(async (tx) => {
    const targetUser = await tx.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        email: true,
        roles: {
          select: {
            roleId: true,
            role: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        member: {
          select: {
            id: true,
            username: true,
            displayName: true,
            membershipStatus: true,
          },
        },
      },
    });

    if (!targetUser) {
      throw new MemberNotFoundError("Target user not found");
    }

    const dbRoles = await tx.role.findMany({
      where: { name: { in: requestedEnumNames } },
      select: { id: true, name: true },
    });

    if (dbRoles.length !== requestedEnumNames.length) {
      const foundSet = new Set<string>(dbRoles.map((r) => r.name));
      const missing = requestedEnumNames.filter((name) => !foundSet.has(name));
      throw new InvalidRoleError(
        `Role(s) not found in database: ${missing.join(", ")}`
      );
    }

    const beforeRoles = targetUser.roles.map((ur) => ur.role.name);
    const afterRoles = dbRoles.map((r) => r.name);

    const hadSuperAdmin = beforeRoles.includes(RoleName.SUPER_ADMIN);
    const willHaveSuperAdmin = afterRoles.includes(RoleName.SUPER_ADMIN);
    const actorIsSuperAdmin = actor.roles.includes(RoleName.SUPER_ADMIN);

    // Privilege Escalation Guard: only SUPER_ADMIN can grant or revoke SUPER_ADMIN
    if (hadSuperAdmin !== willHaveSuperAdmin && !actorIsSuperAdmin) {
      throw new ForbiddenError(
        "Forbidden: Only a SUPER_ADMIN can grant or revoke SUPER_ADMIN"
      );
    }

    // Last Super Admin Guard: prevent revoking SUPER_ADMIN from the last remaining SUPER_ADMIN
    if (hadSuperAdmin && !willHaveSuperAdmin) {
      const remainingSuperAdmins = await tx.userRole.count({
        where: {
          userId: { not: targetUserId },
          role: { name: RoleName.SUPER_ADMIN },
        },
      });

      if (remainingSuperAdmins === 0) {
        throw new LastSuperAdminError(
          "Cannot revoke SUPER_ADMIN from the last remaining SUPER_ADMIN"
        );
      }
    }

    const currentRoleIds = new Set(targetUser.roles.map((ur) => ur.roleId));
    const nextRoleIds = new Set(dbRoles.map((r) => r.id));

    const roleIdsToRemove = Array.from(currentRoleIds).filter(
      (id) => !nextRoleIds.has(id)
    );
    const roleIdsToAdd = Array.from(nextRoleIds).filter(
      (id) => !currentRoleIds.has(id)
    );

    if (roleIdsToRemove.length > 0) {
      await tx.userRole.deleteMany({
        where: {
          userId: targetUserId,
          roleId: { in: roleIdsToRemove },
        },
      });
    }

    if (roleIdsToAdd.length > 0) {
      await tx.userRole.createMany({
        data: roleIdsToAdd.map((roleId) => ({
          userId: targetUserId,
          roleId,
        })),
        skipDuplicates: true,
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "USER_ROLES_UPDATED",
        entity: "User",
        entityId: targetUserId,
        before: sanitizeForAudit({
          targetUserId,
          roles: beforeRoles,
        }) as Prisma.InputJsonValue,
        after: sanitizeForAudit({
          targetUserId,
          roles: afterRoles,
        }) as Prisma.InputJsonValue,
        ip: meta?.ip ?? undefined,
        userAgent: meta?.userAgent ?? undefined,
      },
    });

    return {
      id: targetUser.id,
      name: targetUser.name,
      email: targetUser.email,
      roles: afterRoles,
      member: targetUser.member,
    };
  });
}
