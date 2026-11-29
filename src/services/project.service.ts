import crypto from "node:crypto";
import { ApprovalStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sanitizeForAudit } from "@/services/audit.service";
import { AuthUser } from "@/types/auth.schema";
import {
  CreateProjectInput,
  PublicProjectsQueryInput,
  UpdateProjectInput,
} from "@/types/project.schema";

export class ProjectServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(code: string, message: string, statusCode: number) {
    super(message);
    this.name = "ProjectServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

function slugifyText(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
  return base || "project";
}

function normalizeOptionalUrl(url: string | null | undefined): string | null {
  if (!url || url.trim() === "") return null;
  return url.trim();
}

const projectPublicSelect = {
  id: true,
  title: true,
  slug: true,
  shortDescription: true,
  fullDescription: true,
  category: true,
  status: true,
  approvalStatus: true,
  featured: true,
  githubUrl: true,
  deploymentUrl: true,
  bannerUrl: true,
  createdAt: true,
  updatedAt: true,
  technologies: {
    select: {
      technology: {
        select: {
          id: true,
          name: true,
          slug: true,
          icon: true,
        },
      },
    },
  },
  contributors: {
    select: {
      role: true,
      isLead: true,
      member: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          department: true,
          batchYear: true,
        },
      },
    },
  },
} satisfies Prisma.ProjectSelect;

type ProjectWithRelations = Prisma.ProjectGetPayload<{
  select: typeof projectPublicSelect;
}>;

function formatProject(p: ProjectWithRelations) {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    shortDescription: p.shortDescription,
    fullDescription: p.fullDescription,
    category: p.category,
    status: p.status,
    approvalStatus: p.approvalStatus,
    featured: p.featured,
    githubUrl: p.githubUrl,
    deploymentUrl: p.deploymentUrl,
    bannerUrl: p.bannerUrl,
    technologies: p.technologies.map((t) => t.technology),
    contributors: p.contributors.map((c) => ({
      role: c.role,
      isLead: c.isLead,
      ...c.member,
    })),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

/**
 * Lists published public projects with optional status, category, featured, and search filters.
 */
export async function listPublicProjects(query: PublicProjectsQueryInput) {
  const { status, category, featured, search, page, limit } = query;

  const where: Prisma.ProjectWhereInput = {
    approvalStatus: ApprovalStatus.PUBLISHED,
  };

  if (status) {
    where.status = status;
  }

  if (category) {
    where.category = { equals: category, mode: "insensitive" };
  }

  if (featured !== undefined) {
    where.featured = featured;
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { shortDescription: { contains: search, mode: "insensitive" } },
      { fullDescription: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ];
  }

  const [projects, total] = await prisma.$transaction([
    prisma.project.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: projectPublicSelect,
    }),
    prisma.project.count({ where }),
  ]);

  return {
    items: projects.map(formatProject),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Fetches a single published project by slug. Throws 404 if missing or unpublished.
 */
export async function getPublicProjectBySlug(slug: string) {
  const project = await prisma.project.findFirst({
    where: {
      slug,
      approvalStatus: ApprovalStatus.PUBLISHED,
    },
    select: projectPublicSelect,
  });

  if (!project) {
    throw new ProjectServiceError("NOT_FOUND", "Project not found", 404);
  }

  return formatProject(project);
}

async function resolveTechnologyIds(
  tx: Prisma.TransactionClient,
  techNames: string[]
): Promise<string[]> {
  const uniqueNames = Array.from(
    new Set(techNames.map((n) => n.trim()).filter(Boolean))
  );
  const ids: string[] = [];

  for (const name of uniqueNames) {
    const slug = slugifyText(name);
    const tech = await tx.technology.upsert({
      where: { slug },
      update: {},
      create: { name, slug },
      select: { id: true },
    });
    ids.push(tech.id);
  }

  return ids;
}

/**
 * Creates a new project inside an atomic transaction, validating coverMediaId, slug uniqueness,
 * technologies, and contributor member IDs, and records a PROJECT_CREATED AuditLog entry.
 */
export async function createProject(
  input: CreateProjectInput,
  actor: AuthUser,
  meta?: { ip?: string; userAgent?: string }
) {
  return prisma.$transaction(async (tx) => {
    let resolvedBannerUrl = normalizeOptionalUrl(input.bannerUrl);

    if (input.coverMediaId) {
      const media = await tx.media.findUnique({
        where: { id: input.coverMediaId },
        select: { id: true, url: true },
      });
      if (!media) {
        throw new ProjectServiceError(
          "INVALID_MEDIA_ID",
          "Referenced coverMediaId does not exist",
          400
        );
      }
      resolvedBannerUrl = media.url;
    }

    let finalSlug: string;
    if (input.slug) {
      const existing = await tx.project.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (existing) {
        throw new ProjectServiceError(
          "SLUG_CONFLICT",
          `A project with slug '${input.slug}' already exists`,
          409
        );
      }
      finalSlug = input.slug;
    } else {
      const baseSlug = slugifyText(input.title);
      const existing = await tx.project.findUnique({
        where: { slug: baseSlug },
        select: { id: true },
      });
      finalSlug = existing
        ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
        : baseSlug;
    }

    const techIds = input.technologies
      ? await resolveTechnologyIds(tx, input.technologies)
      : [];

    const contributorIds = input.contributorMemberIds
      ? Array.from(new Set(input.contributorMemberIds))
      : [];

    if (contributorIds.length > 0) {
      const membersCount = await tx.member.count({
        where: { id: { in: contributorIds } },
      });
      if (membersCount !== contributorIds.length) {
        throw new ProjectServiceError(
          "INVALID_CONTRIBUTOR_ID",
          "One or more contributorMemberIds do not exist",
          400
        );
      }
    }

    const created = await tx.project.create({
      data: {
        title: input.title,
        slug: finalSlug,
        shortDescription: input.shortDescription,
        fullDescription: input.fullDescription ?? null,
        category: input.category ?? null,
        status: input.status,
        approvalStatus: input.approvalStatus,
        featured: input.featured,
        githubUrl: normalizeOptionalUrl(input.githubUrl),
        deploymentUrl: normalizeOptionalUrl(input.deploymentUrl),
        bannerUrl: resolvedBannerUrl,
        ...(techIds.length > 0
          ? {
              technologies: {
                create: techIds.map((technologyId) => ({ technologyId })),
              },
            }
          : {}),
        ...(contributorIds.length > 0
          ? {
              contributors: {
                create: contributorIds.map((memberId, index) => ({
                  memberId,
                  isLead: index === 0,
                })),
              },
            }
          : {}),
      },
      select: projectPublicSelect,
    });

    const formatted = formatProject(created);

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PROJECT_CREATED",
        entity: "Project",
        entityId: formatted.id,
        after: sanitizeForAudit(formatted) as Prisma.InputJsonValue,
        ip: meta?.ip ?? undefined,
        userAgent: meta?.userAgent ?? undefined,
      },
    });

    return formatted;
  });
}

/**
 * Updates an existing project inside an atomic transaction and records a PROJECT_UPDATED AuditLog entry.
 */
export async function updateProject(
  projectId: string,
  input: UpdateProjectInput,
  actor: AuthUser,
  meta?: { ip?: string; userAgent?: string }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.project.findUnique({
      where: { id: projectId },
      select: projectPublicSelect,
    });

    if (!existing) {
      throw new ProjectServiceError("NOT_FOUND", "Project not found", 404);
    }

    let nextBannerUrl: string | null | undefined =
      input.bannerUrl !== undefined
        ? normalizeOptionalUrl(input.bannerUrl)
        : undefined;

    if (input.coverMediaId !== undefined) {
      if (input.coverMediaId === null) {
        nextBannerUrl = null;
      } else {
        const media = await tx.media.findUnique({
          where: { id: input.coverMediaId },
          select: { id: true, url: true },
        });
        if (!media) {
          throw new ProjectServiceError(
            "INVALID_MEDIA_ID",
            "Referenced coverMediaId does not exist",
            400
          );
        }
        nextBannerUrl = media.url;
      }
    }

    if (input.slug && input.slug !== existing.slug) {
      const slugTaken = await tx.project.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (slugTaken) {
        throw new ProjectServiceError(
          "SLUG_CONFLICT",
          `A project with slug '${input.slug}' already exists`,
          409
        );
      }
    }

    if (input.technologies !== undefined) {
      const techIds = await resolveTechnologyIds(tx, input.technologies);
      await tx.projectTechnology.deleteMany({ where: { projectId } });
      if (techIds.length > 0) {
        await tx.projectTechnology.createMany({
          data: techIds.map((technologyId) => ({ projectId, technologyId })),
          skipDuplicates: true,
        });
      }
    }

    if (input.contributorMemberIds !== undefined) {
      const contributorIds = Array.from(new Set(input.contributorMemberIds));
      if (contributorIds.length > 0) {
        const membersCount = await tx.member.count({
          where: { id: { in: contributorIds } },
        });
        if (membersCount !== contributorIds.length) {
          throw new ProjectServiceError(
            "INVALID_CONTRIBUTOR_ID",
            "One or more contributorMemberIds do not exist",
            400
          );
        }
      }
      await tx.projectContributor.deleteMany({ where: { projectId } });
      if (contributorIds.length > 0) {
        await tx.projectContributor.createMany({
          data: contributorIds.map((memberId, index) => ({
            projectId,
            memberId,
            isLead: index === 0,
          })),
          skipDuplicates: true,
        });
      }
    }

    const updated = await tx.project.update({
      where: { id: projectId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.shortDescription !== undefined
          ? { shortDescription: input.shortDescription }
          : {}),
        ...(input.fullDescription !== undefined
          ? { fullDescription: input.fullDescription }
          : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.approvalStatus !== undefined
          ? { approvalStatus: input.approvalStatus }
          : {}),
        ...(input.featured !== undefined ? { featured: input.featured } : {}),
        ...(input.githubUrl !== undefined
          ? { githubUrl: normalizeOptionalUrl(input.githubUrl) }
          : {}),
        ...(input.deploymentUrl !== undefined
          ? { deploymentUrl: normalizeOptionalUrl(input.deploymentUrl) }
          : {}),
        ...(nextBannerUrl !== undefined ? { bannerUrl: nextBannerUrl } : {}),
      },
      select: projectPublicSelect,
    });

    const beforeFormatted = formatProject(existing);
    const afterFormatted = formatProject(updated);

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "PROJECT_UPDATED",
        entity: "Project",
        entityId: afterFormatted.id,
        before: sanitizeForAudit(beforeFormatted) as Prisma.InputJsonValue,
        after: sanitizeForAudit(afterFormatted) as Prisma.InputJsonValue,
        ip: meta?.ip ?? undefined,
        userAgent: meta?.userAgent ?? undefined,
      },
    });

    return afterFormatted;
  });
}
