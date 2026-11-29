import crypto from "node:crypto";
import {
  ApplicationStatus,
  MembershipStatus,
  Prisma,
  RoleName,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sanitizeForAudit } from "@/services/audit.service";
import { getPublicSiteSettings } from "@/services/settings.service";
import { AuthUser } from "@/types/auth.schema";
import {
  AdminJoinApplicationsQueryInput,
  ReviewJoinApplicationInput,
  SubmitJoinApplicationInput,
} from "@/types/join-application.schema";

export class JoinApplicationError extends Error {
  statusCode: number;
  code: string;

  constructor(code: string, message: string, statusCode: number) {
    super(message);
    this.name = "JoinApplicationError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

function buildBaseUsername(name: string | null, email: string | null): string {
  const seed = email ? email.split("@")[0] : name || "member";
  const cleaned = seed
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "")
    .slice(0, 24);
  return cleaned || "core-member";
}

function deriveBatchYear(studentYear?: number): number {
  const currentYear = new Date().getUTCFullYear();
  if (studentYear && studentYear >= 1 && studentYear <= 4) {
    return currentYear + (4 - studentYear);
  }
  return currentYear + 2;
}

/**
 * Submits a new membership application for an authenticated student,
 * enforcing recruitment-window, active-membership, and pending-application checks.
 */
export async function submitJoinApplication(
  userId: string,
  input: SubmitJoinApplicationInput
) {
  const settings = await getPublicSiteSettings();
  if (!settings.joinOpen) {
    throw new JoinApplicationError(
      "RECRUITMENT_CLOSED",
      "CoRE recruitment is currently closed",
      403
    );
  }

  const [activeMember, pendingApp] = await prisma.$transaction([
    prisma.member.findUnique({
      where: { userId },
      select: { id: true, membershipStatus: true },
    }),
    prisma.membershipApplication.findFirst({
      where: {
        userId,
        status: ApplicationStatus.PENDING,
      },
      select: { id: true },
    }),
  ]);

  if (activeMember && activeMember.membershipStatus === MembershipStatus.ACTIVE) {
    throw new JoinApplicationError(
      "ALREADY_MEMBER",
      "You are already an active CoRE member",
      409
    );
  }

  if (pendingApp) {
    throw new JoinApplicationError(
      "APPLICATION_PENDING",
      "You already have a pending membership application under review",
      409
    );
  }

  const created = await prisma.membershipApplication.create({
    data: {
      userId,
      status: ApplicationStatus.PENDING,
      statement: input.statement,
      whyJoin: input.whyJoin,
      portfolioUrl: input.portfolioUrl || null,
    },
    select: {
      id: true,
      userId: true,
      status: true,
      statement: true,
      whyJoin: true,
      portfolioUrl: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return created;
}

/**
 * Lists all membership applications submitted by the authenticated user.
 */
export async function getMyJoinApplications(userId: string) {
  return prisma.membershipApplication.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      statement: true,
      whyJoin: true,
      portfolioUrl: true,
      adminNotes: true,
      reviewedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

/**
 * Lists paginated membership applications for ADMIN / SUPER_ADMIN review.
 */
export async function listAdminJoinApplications(
  query: AdminJoinApplicationsQueryInput
) {
  const { status, search, page, limit } = query;

  const where: Prisma.MembershipApplicationWhereInput = {};

  if (status) {
    where.status = status;
  }

  if (search) {
    where.OR = [
      { statement: { contains: search, mode: "insensitive" } },
      { whyJoin: { contains: search, mode: "insensitive" } },
      { user: { name: { contains: search, mode: "insensitive" } } },
      { user: { email: { contains: search, mode: "insensitive" } } },
      {
        user: {
          studentProfile: {
            usn: { contains: search, mode: "insensitive" },
          },
        },
      },
    ];
  }

  const [applications, total] = await prisma.$transaction([
    prisma.membershipApplication.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        statement: true,
        whyJoin: true,
        portfolioUrl: true,
        adminNotes: true,
        reviewedById: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            studentProfile: {
              select: {
                usn: true,
                department: true,
                year: true,
              },
            },
          },
        },
      },
    }),
    prisma.membershipApplication.count({ where }),
  ]);

  const reviewerIds = Array.from(
    new Set(
      applications
        .map((a) => a.reviewedById)
        .filter((id): id is string => Boolean(id))
    )
  );

  const reviewers =
    reviewerIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: reviewerIds } },
          select: { id: true, name: true, email: true },
        })
      : [];

  const reviewerMap = new Map(reviewers.map((r) => [r.id, r]));

  const items = applications.map((app) => ({
    id: app.id,
    status: app.status,
    statement: app.statement,
    whyJoin: app.whyJoin,
    portfolioUrl: app.portfolioUrl,
    adminNotes: app.adminNotes,
    reviewedAt: app.reviewedAt,
    reviewer: app.reviewedById ? reviewerMap.get(app.reviewedById) ?? null : null,
    applicant: app.user,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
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
 * Reviews a PENDING membership application inside an atomic transaction:
 * - On APPROVED: upserts/activates Member (ACTIVE) and grants base MEMBER role in UserRole.
 * - Writes a sanitized JOIN_APPLICATION_REVIEWED AuditLog entry.
 */
export async function reviewJoinApplication(
  applicationId: string,
  input: ReviewJoinApplicationInput,
  actor: AuthUser,
  meta?: { ip?: string; userAgent?: string }
) {
  return prisma.$transaction(async (tx) => {
    const application = await tx.membershipApplication.findUnique({
      where: { id: applicationId },
      select: {
        id: true,
        userId: true,
        status: true,
        adminNotes: true,
        reviewedById: true,
        reviewedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            member: {
              select: {
                id: true,
                username: true,
                displayName: true,
                membershipStatus: true,
                joinedAt: true,
              },
            },
            studentProfile: {
              select: {
                department: true,
                year: true,
              },
            },
          },
        },
      },
    });

    if (!application) {
      throw new JoinApplicationError(
        "NOT_FOUND",
        "Membership application not found",
        404
      );
    }

    if (application.status !== ApplicationStatus.PENDING) {
      throw new JoinApplicationError(
        "ALREADY_REVIEWED",
        `Application has already been reviewed with status '${application.status}'`,
        409
      );
    }

    const now = new Date();
    const updatedApp = await tx.membershipApplication.update({
      where: { id: application.id },
      data: {
        status: input.decision,
        reviewedById: actor.id,
        reviewedAt: now,
        adminNotes: input.reviewNotes ?? null,
      },
      select: {
        id: true,
        userId: true,
        status: true,
        adminNotes: true,
        reviewedById: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (input.decision === ApplicationStatus.APPROVED) {
      if (application.user.member) {
        await tx.member.update({
          where: { id: application.user.member.id },
          data: {
            membershipStatus: MembershipStatus.ACTIVE,
            joinedAt: application.user.member.joinedAt ?? now,
          },
        });
      } else {
        const baseUsername = buildBaseUsername(
          application.user.name,
          application.user.email
        );
        const existingUsername = await tx.member.findUnique({
          where: { username: baseUsername },
          select: { id: true },
        });
        const finalUsername = existingUsername
          ? `${baseUsername}-${crypto.randomBytes(2).toString("hex")}`
          : baseUsername;

        await tx.member.create({
          data: {
            userId: application.userId,
            username: finalUsername,
            displayName:
              application.user.name ||
              application.user.email?.split("@")[0] ||
              "CoRE Member",
            department:
              application.user.studentProfile?.department || "CSE",
            batchYear: deriveBatchYear(application.user.studentProfile?.year),
            membershipStatus: MembershipStatus.ACTIVE,
            joinedAt: now,
          },
        });
      }

      const memberRole = await tx.role.findUnique({
        where: { name: RoleName.MEMBER },
        select: { id: true },
      });

      if (memberRole) {
        await tx.userRole.createMany({
          data: [
            {
              userId: application.userId,
              roleId: memberRole.id,
            },
          ],
          skipDuplicates: true,
        });
      }
    }

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "JOIN_APPLICATION_REVIEWED",
        entity: "MembershipApplication",
        entityId: updatedApp.id,
        before: sanitizeForAudit({
          status: application.status,
          adminNotes: application.adminNotes,
        }) as Prisma.InputJsonValue,
        after: sanitizeForAudit({
          status: updatedApp.status,
          adminNotes: updatedApp.adminNotes,
          reviewedById: actor.id,
        }) as Prisma.InputJsonValue,
        ip: meta?.ip ?? undefined,
        userAgent: meta?.userAgent ?? undefined,
      },
    });

    return updatedApp;
  });
}
