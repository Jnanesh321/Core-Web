import crypto from "node:crypto";
import { AnnouncementPriority, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sanitizeForAudit } from "@/services/audit.service";
import { AuthUser } from "@/types/auth.schema";
import {
  CreateAnnouncementInput,
  PublicAnnouncementsQueryInput,
  UpdateAnnouncementInput,
} from "@/types/announcement.schema";

export class AnnouncementServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(code: string, message: string, statusCode: number) {
    super(message);
    this.name = "AnnouncementServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
  return base || "announcement";
}

const announcementSelect = {
  id: true,
  title: true,
  slug: true,
  content: true,
  priority: true,
  published: true,
  publishedAt: true,
  eventId: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: {
      id: true,
      name: true,
    },
  },
  event: {
    select: {
      id: true,
      title: true,
      slug: true,
    },
  },
} satisfies Prisma.AnnouncementSelect;

/**
 * Lists published announcements ordered by priority (URGENT/IMPORTANT pinned first),
 * then newest publishedAt / createdAt.
 */
export async function listPublicAnnouncements(
  query: PublicAnnouncementsQueryInput
) {
  const { pinned, priority, search, page, limit } = query;

  const where: Prisma.AnnouncementWhereInput = {
    published: true,
  };

  if (priority) {
    where.priority = priority;
  } else if (pinned === true) {
    where.priority = {
      in: [AnnouncementPriority.IMPORTANT, AnnouncementPriority.URGENT],
    };
  } else if (pinned === false) {
    where.priority = AnnouncementPriority.NORMAL;
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { content: { contains: search, mode: "insensitive" } },
    ];
  }

  const [items, total] = await prisma.$transaction([
    prisma.announcement.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [
        { priority: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],
      select: announcementSelect,
    }),
    prisma.announcement.count({ where }),
  ]);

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
 * Creates a new announcement inside an atomic transaction and records
 * an ANNOUNCEMENT_CREATED AuditLog entry.
 */
export async function createAnnouncement(
  input: CreateAnnouncementInput,
  actor: AuthUser,
  meta?: { ip?: string; userAgent?: string }
) {
  return prisma.$transaction(async (tx) => {
    let finalSlug: string;
    if (input.slug) {
      const existing = await tx.announcement.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (existing) {
        throw new AnnouncementServiceError(
          "SLUG_CONFLICT",
          `An announcement with slug '${input.slug}' already exists`,
          409
        );
      }
      finalSlug = input.slug;
    } else {
      const baseSlug = slugifyTitle(input.title);
      const existing = await tx.announcement.findUnique({
        where: { slug: baseSlug },
        select: { id: true },
      });
      finalSlug = existing
        ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
        : baseSlug;
    }

    if (input.eventId) {
      const event = await tx.event.findUnique({
        where: { id: input.eventId },
        select: { id: true },
      });
      if (!event) {
        throw new AnnouncementServiceError(
          "INVALID_EVENT_ID",
          "Referenced eventId does not exist",
          400
        );
      }
    }

    const publishedAt =
      input.publishedAt !== undefined
        ? input.publishedAt
        : input.published
          ? new Date()
          : null;

    const created = await tx.announcement.create({
      data: {
        title: input.title,
        slug: finalSlug,
        content: input.content,
        priority: input.priority,
        published: input.published,
        publishedAt,
        authorId: actor.id,
        eventId: input.eventId ?? null,
      },
      select: announcementSelect,
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "ANNOUNCEMENT_CREATED",
        entity: "Announcement",
        entityId: created.id,
        after: sanitizeForAudit(created) as Prisma.InputJsonValue,
        ip: meta?.ip ?? undefined,
        userAgent: meta?.userAgent ?? undefined,
      },
    });

    return created;
  });
}

/**
 * Updates an existing announcement inside an atomic transaction and records
 * an ANNOUNCEMENT_UPDATED AuditLog entry.
 */
export async function updateAnnouncement(
  announcementId: string,
  input: UpdateAnnouncementInput,
  actor: AuthUser,
  meta?: { ip?: string; userAgent?: string }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.announcement.findUnique({
      where: { id: announcementId },
      select: announcementSelect,
    });

    if (!existing) {
      throw new AnnouncementServiceError(
        "NOT_FOUND",
        "Announcement not found",
        404
      );
    }

    if (input.slug && input.slug !== existing.slug) {
      const slugTaken = await tx.announcement.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (slugTaken) {
        throw new AnnouncementServiceError(
          "SLUG_CONFLICT",
          `An announcement with slug '${input.slug}' already exists`,
          409
        );
      }
    }

    if (input.eventId) {
      const event = await tx.event.findUnique({
        where: { id: input.eventId },
        select: { id: true },
      });
      if (!event) {
        throw new AnnouncementServiceError(
          "INVALID_EVENT_ID",
          "Referenced eventId does not exist",
          400
        );
      }
    }

    const nextPublishedAt =
      input.publishedAt !== undefined
        ? input.publishedAt
        : input.published === true && !existing.publishedAt
          ? new Date()
          : undefined;

    const updated = await tx.announcement.update({
      where: { id: announcementId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.content !== undefined ? { content: input.content } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.published !== undefined
          ? { published: input.published }
          : {}),
        ...(nextPublishedAt !== undefined
          ? { publishedAt: nextPublishedAt }
          : {}),
        ...(input.eventId !== undefined ? { eventId: input.eventId } : {}),
      },
      select: announcementSelect,
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "ANNOUNCEMENT_UPDATED",
        entity: "Announcement",
        entityId: updated.id,
        before: sanitizeForAudit(existing) as Prisma.InputJsonValue,
        after: sanitizeForAudit(updated) as Prisma.InputJsonValue,
        ip: meta?.ip ?? undefined,
        userAgent: meta?.userAgent ?? undefined,
      },
    });

    return updated;
  });
}
