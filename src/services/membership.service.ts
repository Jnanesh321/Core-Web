import { prisma } from "@/lib/prisma";
import { ApplicationStatus, MembershipStatus, Prisma, RoleName } from "@prisma/client";
import {
  AdminApplicationsQuery,
  AdminDecisionInput,
  MembershipApplicationInput,
} from "@/types/membership.schema";
import { getStudentDirectory } from "@/services/adapters";
import { logAudit } from "@/services/audit.service";
import { AuditActions } from "@/types/audit";

export class DuplicatePendingApplicationError extends Error {
  statusCode = 409;
  constructor(message = "You already have a pending membership application") {
    super(message);
    this.name = "DuplicatePendingApplicationError";
  }
}

export class AlreadyMemberError extends Error {
  statusCode = 409;
  constructor(message = "You are already an approved CoRE member") {
    super(message);
    this.name = "AlreadyMemberError";
  }
}

export class ApplicationNotFoundError extends Error {
  statusCode = 404;
  constructor(message = "Membership application not found") {
    super(message);
    this.name = "ApplicationNotFoundError";
  }
}

export class ApplicationAlreadyProcessedError extends Error {
  statusCode = 409;
  constructor(message = "Application has already been reviewed") {
    super(message);
    this.name = "ApplicationAlreadyProcessedError";
  }
}

/**
 * Generates a clean, unique username for a new member, handling collisions with numeric suffixes.
 */
export async function generateUniqueUsername(
  baseName: string,
  tx: Prisma.TransactionClient = prisma
): Promise<string> {
  const sanitized = baseName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");

  const base = sanitized.length >= 3 ? sanitized : `member_${Date.now()}`;

  let candidate = base;
  let counter = 1;

  while (true) {
    const existing = await tx.member.findUnique({
      where: { username: candidate },
      select: { id: true },
    });
    if (!existing) {
      return candidate;
    }
    candidate = `${base}_${counter}`;
    counter++;
  }
}

export async function submitMembershipApplication(
  userId: string,
  input: MembershipApplicationInput
) {
  // 1. Verify user is not already a member
  const existingMember = await prisma.member.findUnique({
    where: { userId },
  });
  if (existingMember) {
    throw new AlreadyMemberError();
  }

  // 2. Verify no pending application exists
  const pendingApp = await prisma.membershipApplication.findFirst({
    where: {
      userId,
      status: ApplicationStatus.PENDING,
    },
  });
  if (pendingApp) {
    throw new DuplicatePendingApplicationError();
  }

  // 3. Optional student directory lookup
  const directory = getStudentDirectory();
  try {
    await directory.findByUsn(input.usn);
  } catch (err) {
    // Directory failure or miss must NOT fail the application submission
    console.warn("[MembershipService] Directory verification lookup skipped or failed:", err);
  }

  // 4. Atomic StudentProfile upsert and MembershipApplication creation
  return await prisma.$transaction(async (tx) => {
    await tx.studentProfile.upsert({
      where: { userId },
      update: {
        usn: input.usn,
        department: input.department,
        year: input.year,
      },
      create: {
        userId,
        usn: input.usn,
        department: input.department,
        year: input.year,
      },
    });

    const application = await tx.membershipApplication.create({
      data: {
        userId,
        status: ApplicationStatus.PENDING,
        statement: input.motivation,
        whyJoin: JSON.stringify({
          interests: input.interests,
          skills: input.skills,
        }),
        portfolioUrl: input.githubUrl || null,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
      },
    });

    return application;
  });
}

export async function getAdminApplications(query: AdminApplicationsQuery) {
  const { status, cursor, limit } = query;

  const applications = await prisma.membershipApplication.findMany({
    where: {
      status: status ? status : undefined,
    },
    take: limit + 1,
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
    orderBy: { createdAt: "desc" },
    include: {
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
  });

  let nextCursor: string | null = null;
  if (applications.length > limit) {
    const nextItem = applications.pop();
    nextCursor = nextItem?.id ?? null;
  }

  return {
    items: applications,
    nextCursor,
  };
}

export async function reviewMembershipApplication(
  applicationId: string,
  adminId: string,
  input: AdminDecisionInput
) {
  const { decision, note } = input;

  // Run the review inside a transaction to prevent race conditions & ensure atomicity
  const result = await prisma.$transaction(async (tx) => {
    // Verify application is still pending
    const app = await tx.membershipApplication.findUnique({
      where: { id: applicationId },
      include: {
        user: {
          include: {
            studentProfile: true,
            roles: {
              include: {
                role: true,
              },
            },
          },
        },
      },
    });

    if (!app) {
      throw new ApplicationNotFoundError();
    }

    if (app.status !== ApplicationStatus.PENDING) {
      throw new ApplicationAlreadyProcessedError();
    }

    let nextStatus: ApplicationStatus;
    if (decision === "APPROVE") {
      nextStatus = ApplicationStatus.APPROVED;
    } else if (decision === "REJECT") {
      nextStatus = ApplicationStatus.REJECTED;
    } else {
      nextStatus = ApplicationStatus.MORE_INFO;
    }

    // Update application record
    const updatedApp = await tx.membershipApplication.update({
      where: { id: applicationId },
      data: {
        status: nextStatus,
        adminNotes: note ?? null,
        reviewedById: adminId,
        reviewedAt: new Date(),
      },
    });

    if (decision === "APPROVE") {
      // 1. Generate unique username
      const userDisplayName = app.user.name || `student_${app.user.id.slice(-6)}`;
      const username = await generateUniqueUsername(userDisplayName, tx);

      // 2. Calculate batchYear
      const currentYear = new Date().getFullYear();
      const studentYear = app.user.studentProfile?.year ?? 1;
      const batchYear = currentYear + (4 - studentYear);
      const department = app.user.studentProfile?.department ?? "CoRE";

      // 3. Create Member profile
      const member = await tx.member.create({
        data: {
          userId: app.userId,
          username,
          displayName: userDisplayName,
          department,
          batchYear,
          membershipStatus: MembershipStatus.ACTIVE,
          joinedAt: new Date(),
        },
      });

      // 4. Assign MEMBER role
      let memberRole = await tx.role.findUnique({
        where: { name: RoleName.MEMBER },
      });
      if (!memberRole) {
        memberRole = await tx.role.create({
          data: {
            name: RoleName.MEMBER,
            description: "Approved CoRE Member",
          },
        });
      }

      const hasMemberRole = app.user.roles.some((r) => r.role.name === RoleName.MEMBER);
      if (!hasMemberRole) {
        await tx.userRole.create({
          data: {
            userId: app.userId,
            roleId: memberRole.id,
          },
        });
      }

      // 5. Copy submitted skills
      if (app.whyJoin) {
        try {
          const parsedWhyJoin = JSON.parse(app.whyJoin);
          if (Array.isArray(parsedWhyJoin.skills)) {
            for (const skillName of parsedWhyJoin.skills) {
              if (typeof skillName === "string" && skillName.trim()) {
                const trimmed = skillName.trim();
                const skillRecord = await tx.skill.upsert({
                  where: { name: trimmed },
                  update: {},
                  create: { name: trimmed },
                });

                await tx.memberSkill.upsert({
                  where: {
                    memberId_skillId: {
                      memberId: member.id,
                      skillId: skillRecord.id,
                    },
                  },
                  update: {},
                  create: {
                    memberId: member.id,
                    skillId: skillRecord.id,
                  },
                });
              }
            }
          }
        } catch {
          // ignore skill parse failure
        }
      }
    }

    return updatedApp;
  });

  // Audit logging outside transaction (guaranteed non-throwing, never logs PII)
  if (decision === "APPROVE") {
    await logAudit({
      action: AuditActions.APPLICATION_APPROVED,
      entity: "MembershipApplication",
      entityId: applicationId,
      actorId: adminId,
      after: {
        applicationId,
        decision,
      },
    });
  } else if (decision === "REJECT") {
    await logAudit({
      action: AuditActions.APPLICATION_REJECTED,
      entity: "MembershipApplication",
      entityId: applicationId,
      actorId: adminId,
      after: {
        applicationId,
        decision,
      },
    });
  }

  return {
    ok: true,
    data: {
      applicationId: result.id,
      status: result.status,
      decision,
    },
  };
}
