import crypto from "node:crypto";
import { EventStatus, Prisma, RegistrationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sanitizeForAudit } from "@/services/audit.service";
import { AuthUser } from "@/types/auth.schema";
import {
  CreateEventInput,
  PublicEventsQueryInput,
  RegisterForEventInput,
  UpdateEventInput,
} from "@/types/event.schema";

export class EventServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(code: string, message: string, statusCode: number) {
    super(message);
    this.name = "EventServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

const PUBLIC_EVENT_STATUSES: EventStatus[] = [
  EventStatus.UPCOMING,
  EventStatus.REGISTRATION_OPEN,
  EventStatus.REGISTRATION_CLOSED,
  EventStatus.ONGOING,
  EventStatus.COMPLETED,
  EventStatus.ARCHIVED,
];

const ACTIVE_REGISTRATION_STATUSES: RegistrationStatus[] = [
  RegistrationStatus.REGISTERED,
  RegistrationStatus.ATTENDED,
];

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
  return base || "event";
}

function computeSpotsRemaining(
  capacity: number | null,
  registeredCount: number
): number | null {
  if (capacity === null) return null;
  return Math.max(0, capacity - registeredCount);
}

/**
 * Lists published/public events with timeframe, status, series, and search filters.
 */
export async function listPublicEvents(query: PublicEventsQueryInput) {
  const { timeframe, status, seriesSlug, search, page, limit } = query;
  const now = new Date();

  const where: Prisma.EventWhereInput = {
    status: { in: PUBLIC_EVENT_STATUSES },
  };

  if (status) {
    if (!PUBLIC_EVENT_STATUSES.includes(status)) {
      return {
        items: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }
    where.status = status;
  }

  if (timeframe === "upcoming") {
    where.startAt = { gte: now };
  } else if (timeframe === "past") {
    where.startAt = { lt: now };
  }

  if (seriesSlug) {
    where.series = { slug: seriesSlug };
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { tagLine: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { location: { contains: search, mode: "insensitive" } },
    ];
  }

  const [events, total] = await prisma.$transaction([
    prisma.event.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { startAt: timeframe === "past" ? "desc" : "asc" },
      select: {
        id: true,
        title: true,
        slug: true,
        tagLine: true,
        description: true,
        location: true,
        isOnline: true,
        startAt: true,
        endAt: true,
        registrationDeadline: true,
        capacity: true,
        bannerUrl: true,
        status: true,
        eligibility: true,
        series: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            registrations: {
              where: {
                status: { in: ACTIVE_REGISTRATION_STATUSES },
              },
            },
          },
        },
      },
    }),
    prisma.event.count({ where }),
  ]);

  const items = events.map((ev) => {
    const registeredCount = ev._count.registrations;
    return {
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      tagLine: ev.tagLine,
      description: ev.description,
      location: ev.location,
      isOnline: ev.isOnline,
      startAt: ev.startAt,
      endAt: ev.endAt,
      registrationDeadline: ev.registrationDeadline,
      capacity: ev.capacity,
      registeredCount,
      spotsRemaining: computeSpotsRemaining(ev.capacity, registeredCount),
      bannerUrl: ev.bannerUrl,
      status: ev.status,
      eligibility: ev.eligibility,
      series: ev.series,
    };
  });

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
 * Fetches full details for a single published event by slug.
 */
export async function getPublicEventBySlug(slug: string) {
  const ev = await prisma.event.findFirst({
    where: {
      slug,
      status: { in: PUBLIC_EVENT_STATUSES },
    },
    select: {
      id: true,
      title: true,
      slug: true,
      tagLine: true,
      description: true,
      location: true,
      isOnline: true,
      startAt: true,
      endAt: true,
      registrationDeadline: true,
      capacity: true,
      bannerUrl: true,
      status: true,
      eligibility: true,
      createdAt: true,
      updatedAt: true,
      series: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      schedule: {
        orderBy: { startTime: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          startTime: true,
          endTime: true,
          speaker: true,
          room: true,
        },
      },
      rules: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          rule: true,
          order: true,
        },
      },
      _count: {
        select: {
          registrations: {
            where: {
              status: { in: ACTIVE_REGISTRATION_STATUSES },
            },
          },
        },
      },
    },
  });

  if (!ev) {
    throw new EventServiceError("NOT_FOUND", "Event not found", 404);
  }

  const registeredCount = ev._count.registrations;

  return {
    id: ev.id,
    title: ev.title,
    slug: ev.slug,
    tagLine: ev.tagLine,
    description: ev.description,
    location: ev.location,
    isOnline: ev.isOnline,
    startAt: ev.startAt,
    endAt: ev.endAt,
    registrationDeadline: ev.registrationDeadline,
    capacity: ev.capacity,
    registeredCount,
    spotsRemaining: computeSpotsRemaining(ev.capacity, registeredCount),
    bannerUrl: ev.bannerUrl,
    status: ev.status,
    eligibility: ev.eligibility,
    series: ev.series,
    schedule: ev.schedule,
    rules: ev.rules,
    createdAt: ev.createdAt,
    updatedAt: ev.updatedAt,
  };
}

/**
 * Creates a new event inside an atomic transaction, validating coverMediaId and slug uniqueness,
 * and records an EVENT_CREATED AuditLog entry.
 */
export async function createEvent(
  input: CreateEventInput,
  actor: AuthUser,
  meta?: { ip?: string; userAgent?: string }
) {
  return prisma.$transaction(async (tx) => {
    let resolvedBannerUrl = input.bannerUrl ?? null;

    if (input.coverMediaId) {
      const media = await tx.media.findUnique({
        where: { id: input.coverMediaId },
        select: { id: true, url: true },
      });
      if (!media) {
        throw new EventServiceError(
          "INVALID_MEDIA_ID",
          "Referenced coverMediaId does not exist",
          400
        );
      }
      resolvedBannerUrl = media.url;
    }

    let finalSlug: string;
    if (input.slug) {
      const existing = await tx.event.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (existing) {
        throw new EventServiceError(
          "SLUG_CONFLICT",
          `An event with slug '${input.slug}' already exists`,
          409
        );
      }
      finalSlug = input.slug;
    } else {
      const baseSlug = slugifyTitle(input.title);
      const existing = await tx.event.findUnique({
        where: { slug: baseSlug },
        select: { id: true },
      });
      finalSlug = existing
        ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
        : baseSlug;
    }

    const created = await tx.event.create({
      data: {
        title: input.title,
        slug: finalSlug,
        tagLine: input.tagLine,
        description: input.description,
        location: input.location,
        isOnline: input.isOnline,
        startAt: input.startAt,
        endAt: input.endAt,
        registrationDeadline: input.registrationDeadline ?? null,
        capacity: input.capacity ?? null,
        bannerUrl: resolvedBannerUrl,
        status: input.status,
        eligibility: input.eligibility,
        seriesId: input.seriesId ?? null,
        organizers: {
          create: {
            userId: actor.id,
            role: "Lead Organizer",
          },
        },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        tagLine: true,
        description: true,
        location: true,
        isOnline: true,
        startAt: true,
        endAt: true,
        registrationDeadline: true,
        capacity: true,
        bannerUrl: true,
        status: true,
        eligibility: true,
        seriesId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "EVENT_CREATED",
        entity: "Event",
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
 * Updates an existing event inside an atomic transaction, validating dates, coverMediaId,
 * and slug uniqueness, and records an EVENT_UPDATED AuditLog entry.
 */
export async function updateEvent(
  eventId: string,
  input: UpdateEventInput,
  actor: AuthUser,
  meta?: { ip?: string; userAgent?: string }
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        title: true,
        slug: true,
        tagLine: true,
        description: true,
        location: true,
        isOnline: true,
        startAt: true,
        endAt: true,
        registrationDeadline: true,
        capacity: true,
        bannerUrl: true,
        status: true,
        eligibility: true,
        seriesId: true,
      },
    });

    if (!existing) {
      throw new EventServiceError("NOT_FOUND", "Event not found", 404);
    }

    const effectiveStartAt = input.startAt ?? existing.startAt;
    const effectiveEndAt = input.endAt ?? existing.endAt;
    if (effectiveEndAt <= effectiveStartAt) {
      throw new EventServiceError(
        "INVALID_DATES",
        "endAt must be after startAt",
        400
      );
    }

    let nextBannerUrl = input.bannerUrl;
    if (input.coverMediaId !== undefined) {
      if (input.coverMediaId === null) {
        nextBannerUrl = null;
      } else {
        const media = await tx.media.findUnique({
          where: { id: input.coverMediaId },
          select: { id: true, url: true },
        });
        if (!media) {
          throw new EventServiceError(
            "INVALID_MEDIA_ID",
            "Referenced coverMediaId does not exist",
            400
          );
        }
        nextBannerUrl = media.url;
      }
    }

    if (input.slug && input.slug !== existing.slug) {
      const slugTaken = await tx.event.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (slugTaken) {
        throw new EventServiceError(
          "SLUG_CONFLICT",
          `An event with slug '${input.slug}' already exists`,
          409
        );
      }
    }

    const updated = await tx.event.update({
      where: { id: eventId },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.tagLine !== undefined ? { tagLine: input.tagLine } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.isOnline !== undefined ? { isOnline: input.isOnline } : {}),
        ...(input.startAt !== undefined ? { startAt: input.startAt } : {}),
        ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
        ...(input.registrationDeadline !== undefined
          ? { registrationDeadline: input.registrationDeadline }
          : {}),
        ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
        ...(nextBannerUrl !== undefined ? { bannerUrl: nextBannerUrl } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.eligibility !== undefined
          ? { eligibility: input.eligibility }
          : {}),
        ...(input.seriesId !== undefined ? { seriesId: input.seriesId } : {}),
      },
      select: {
        id: true,
        title: true,
        slug: true,
        tagLine: true,
        description: true,
        location: true,
        isOnline: true,
        startAt: true,
        endAt: true,
        registrationDeadline: true,
        capacity: true,
        bannerUrl: true,
        status: true,
        eligibility: true,
        seriesId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "EVENT_UPDATED",
        entity: "Event",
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

/**
 * Registers an authenticated student/user for a published event inside a transaction
 * to enforce registration status, deadline, duplicate checks, and capacity limits.
 */
export async function registerStudentForEvent(
  slug: string,
  userId: string,
  payload: RegisterForEventInput
) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { slug },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        startAt: true,
        registrationDeadline: true,
        capacity: true,
      },
    });

    if (!event || !PUBLIC_EVENT_STATUSES.includes(event.status)) {
      throw new EventServiceError("NOT_FOUND", "Event not found", 404);
    }

    if (event.status !== EventStatus.REGISTRATION_OPEN) {
      throw new EventServiceError(
        "EVENT_CLOSED",
        "Registrations are not currently open for this event",
        400
      );
    }

    const now = new Date();
    if (
      (event.registrationDeadline && now > event.registrationDeadline) ||
      now >= event.startAt
    ) {
      throw new EventServiceError(
        "REGISTRATION_CLOSED",
        "The registration deadline for this event has passed",
        400
      );
    }

    const existingReg = await tx.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId,
        },
      },
      select: { id: true, status: true },
    });

    if (existingReg && existingReg.status !== RegistrationStatus.CANCELLED) {
      throw new EventServiceError(
        "ALREADY_REGISTERED",
        "You are already registered for this event",
        409
      );
    }

    if (event.capacity !== null) {
      // Acquire row-level lock on the Event row to serialize concurrent capacity checks
      await tx.$queryRaw`SELECT id FROM "events" WHERE id = ${event.id} FOR UPDATE`;

      const activeCount = await tx.eventRegistration.count({
        where: {
          eventId: event.id,
          status: { in: ACTIVE_REGISTRATION_STATUSES },
        },
      });

      if (activeCount >= event.capacity) {
        throw new EventServiceError(
          "EVENT_FULL",
          "This event has reached full capacity",
          409
        );
      }
    }

    const customAnswersData: Prisma.InputJsonValue | undefined =
      payload.notes || payload.customAnswers
        ? ({
            ...(payload.customAnswers ?? {}),
            ...(payload.notes ? { notes: payload.notes } : {}),
          } as Prisma.InputJsonValue)
        : undefined;

    const registration = existingReg
      ? await tx.eventRegistration.update({
          where: { id: existingReg.id },
          data: {
            status: RegistrationStatus.REGISTERED,
            registeredAt: now,
            ...(customAnswersData !== undefined
              ? { customAnswers: customAnswersData }
              : {}),
          },
          select: {
            id: true,
            eventId: true,
            status: true,
            registeredAt: true,
          },
        })
      : await tx.eventRegistration.create({
          data: {
            eventId: event.id,
            userId,
            status: RegistrationStatus.REGISTERED,
            registeredAt: now,
            ...(customAnswersData !== undefined
              ? { customAnswers: customAnswersData }
              : {}),
          },
          select: {
            id: true,
            eventId: true,
            status: true,
            registeredAt: true,
          },
        });

    return {
      registrationId: registration.id,
      eventId: event.id,
      eventSlug: event.slug,
      eventTitle: event.title,
      status: registration.status,
      registeredAt: registration.registeredAt,
    };
  });
}

/**
 * Lists all active event registrations for the authenticated user ordered by event start date.
 */
export async function listUserEventRegistrations(userId: string) {
  const registrations = await prisma.eventRegistration.findMany({
    where: {
      userId,
      status: { not: RegistrationStatus.CANCELLED },
    },
    orderBy: {
      event: {
        startAt: "asc",
      },
    },
    select: {
      id: true,
      status: true,
      registeredAt: true,
      attendedAt: true,
      event: {
        select: {
          id: true,
          title: true,
          slug: true,
          tagLine: true,
          location: true,
          isOnline: true,
          startAt: true,
          endAt: true,
          bannerUrl: true,
          status: true,
        },
      },
    },
  });

  return registrations;
}
