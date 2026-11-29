import { prisma } from "@/lib/prisma";
import { EventStatus, Prisma } from "@prisma/client";
import {
  CreateAdminEventInput,
  UpdateAdminEventInput,
} from "@/types/admin-event.schema";

export class DuplicateSlugError extends Error {
  statusCode = 409;
  constructor(message = "An event with this slug already exists") {
    super(message);
    this.name = "DuplicateSlugError";
  }
}

export class AdminEventNotFoundError extends Error {
  statusCode = 404;
  constructor(message = "Event not found") {
    super(message);
    this.name = "AdminEventNotFoundError";
  }
}

export class InvalidStatusTransitionError extends Error {
  statusCode = 400;
  code = "INVALID_STATUS_TRANSITION";
  constructor(current: EventStatus, next: EventStatus) {
    super(`Cannot transition event status from ${current} to ${next}`);
    this.name = "InvalidStatusTransitionError";
  }
}

export const EVENT_STATUS_TRANSITIONS: Record<EventStatus, EventStatus[]> = {
  [EventStatus.DRAFT]: [EventStatus.UPCOMING, EventStatus.REGISTRATION_OPEN],
  [EventStatus.UPCOMING]: [EventStatus.REGISTRATION_OPEN, EventStatus.ARCHIVED],
  [EventStatus.REGISTRATION_OPEN]: [
    EventStatus.REGISTRATION_CLOSED,
    EventStatus.ONGOING,
  ],
  [EventStatus.REGISTRATION_CLOSED]: [
    EventStatus.REGISTRATION_OPEN,
    EventStatus.ONGOING,
  ],
  [EventStatus.ONGOING]: [EventStatus.COMPLETED],
  [EventStatus.COMPLETED]: [EventStatus.ARCHIVED],
  [EventStatus.ARCHIVED]: [],
  [EventStatus.CANCELLED]: [],
};

export function validateStatusTransition(
  currentStatus: EventStatus,
  targetStatus: EventStatus
): void {
  const allowed = EVENT_STATUS_TRANSITIONS[currentStatus] ?? [];
  if (!allowed.includes(targetStatus)) {
    throw new InvalidStatusTransitionError(currentStatus, targetStatus);
  }
}

export async function createAdminEvent(
  input: CreateAdminEventInput,
  creatorUserId?: string
) {
  // 1. Slug uniqueness pre-check
  const existing = await prisma.event.findUnique({
    where: { slug: input.slug },
  });
  if (existing) {
    throw new DuplicateSlugError();
  }

  // 2. Atomic Event, Schedule, and Rules creation
  return await prisma.$transaction(async (tx) => {
    const event = await tx.event.create({
      data: {
        title: input.title,
        slug: input.slug,
        tagLine: input.tagLine || null,
        description: input.description || null,
        location: input.location || null,
        isOnline: input.isOnline,
        startAt: new Date(input.startAt),
        endAt: new Date(input.endAt),
        registrationDeadline: input.registrationDeadline
          ? new Date(input.registrationDeadline)
          : null,
        capacity: input.capacity ?? null,
        bannerUrl: input.bannerUrl || null,
        eligibility: input.eligibility || null,
        status: EventStatus.DRAFT,
        schedule: input.schedule
          ? {
              create: input.schedule.map((item) => ({
                title: item.title,
                description: item.description || null,
                startTime: new Date(item.startTime),
                endTime: new Date(item.endTime),
                speaker: item.speaker || null,
                room: item.room || null,
              })),
            }
          : undefined,
        rules: input.rules
          ? {
              create: input.rules.map((rule) => ({
                rule: rule.rule,
                order: rule.order,
              })),
            }
          : undefined,
        organizers: creatorUserId
          ? {
              create: {
                userId: creatorUserId,
                role: "LEAD_ORGANIZER",
              },
            }
          : undefined,
      },
      include: {
        schedule: true,
        rules: true,
        organizers: true,
      },
    });

    return event;
  });
}

export async function updateAdminEvent(
  id: string,
  input: UpdateAdminEventInput
) {
  return await prisma.$transaction(async (tx) => {
    const existing = await tx.event.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AdminEventNotFoundError();
    }

    if (input.slug && input.slug !== existing.slug) {
      const slugClash = await tx.event.findUnique({
        where: { slug: input.slug },
      });
      if (slugClash) {
        throw new DuplicateSlugError();
      }
    }

    // Replace schedule if provided
    if (input.schedule !== undefined) {
      await tx.eventScheduleItem.deleteMany({
        where: { eventId: id },
      });

      if (input.schedule.length > 0) {
        await tx.eventScheduleItem.createMany({
          data: input.schedule.map((item) => ({
            eventId: id,
            title: item.title,
            description: item.description || null,
            startTime: new Date(item.startTime),
            endTime: new Date(item.endTime),
            speaker: item.speaker || null,
            room: item.room || null,
          })),
        });
      }
    }

    // Replace rules if provided
    if (input.rules !== undefined) {
      await tx.eventRule.deleteMany({
        where: { eventId: id },
      });

      if (input.rules.length > 0) {
        await tx.eventRule.createMany({
          data: input.rules.map((r) => ({
            eventId: id,
            rule: r.rule,
            order: r.order,
          })),
        });
      }
    }

    // Update event metadata
    const updated = await tx.event.update({
      where: { id },
      data: {
        title: input.title,
        slug: input.slug,
        tagLine: input.tagLine !== undefined ? input.tagLine : undefined,
        description: input.description !== undefined ? input.description : undefined,
        location: input.location !== undefined ? input.location : undefined,
        isOnline: input.isOnline !== undefined ? input.isOnline : undefined,
        startAt: input.startAt ? new Date(input.startAt) : undefined,
        endAt: input.endAt ? new Date(input.endAt) : undefined,
        registrationDeadline:
          input.registrationDeadline !== undefined
            ? input.registrationDeadline
              ? new Date(input.registrationDeadline)
              : null
            : undefined,
        capacity: input.capacity !== undefined ? input.capacity : undefined,
        bannerUrl: input.bannerUrl !== undefined ? input.bannerUrl : undefined,
        eligibility: input.eligibility !== undefined ? input.eligibility : undefined,
      },
      include: {
        schedule: true,
        rules: true,
      },
    });

    return updated;
  });
}

export async function updateAdminEventStatus(
  id: string,
  targetStatus: EventStatus
) {
  return await prisma.$transaction(async (tx) => {
    // 1. Lock event row to prevent concurrent status collisions
    const rows = await tx.$queryRaw<Array<{ id: string; status: EventStatus }>>`
      SELECT id, status FROM events WHERE id = ${id} FOR UPDATE
    `;

    if (!rows || rows.length === 0) {
      throw new AdminEventNotFoundError();
    }

    const currentStatus = rows[0].status;

    // 2. State machine validation
    validateStatusTransition(currentStatus, targetStatus);

    // 3. Update status
    const updated = await tx.event.update({
      where: { id },
      data: { status: targetStatus },
    });

    return updated;
  });
}
