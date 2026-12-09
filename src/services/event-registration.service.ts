import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { EventStatus, Prisma, RegistrationStatus, RoleName } from "@prisma/client";
import { RegisterEventInput } from "@/types/event-registration.schema";
import { hasRole } from "@/lib/permissions";

export function generatePassCode(): string {
  return `CORE-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export class EventNotFoundError extends Error {
  statusCode = 404;
  constructor(message = "Event not found") {
    super(message);
    this.name = "EventNotFoundError";
  }
}

export class RegistrationClosedError extends Error {
  statusCode = 409;
  constructor(message = "Registration for this event is closed or unavailable") {
    super(message);
    this.name = "RegistrationClosedError";
  }
}

export class IneligibleForEventError extends Error {
  statusCode = 403;
  constructor(message = "You are not eligible to register for this event") {
    super(message);
    this.name = "IneligibleForEventError";
  }
}

export class EventCapacityReachedError extends Error {
  statusCode = 409;
  constructor(message = "Event registration capacity has been reached") {
    super(message);
    this.name = "EventCapacityReachedError";
  }
}

export interface DuplicateRegistrationDetails {
  registration: {
    id: string;
    passCode: string;
    status: RegistrationStatus;
    registeredAt: Date;
    event: {
      id: string;
      slug: string;
      title: string;
      startAt: Date;
      venue: string | null;
    };
  };
}

export class DuplicateRegistrationError extends Error {
  statusCode = 409;
  details?: DuplicateRegistrationDetails;
  constructor(
    message = "Already registered for this event",
    details?: DuplicateRegistrationDetails
  ) {
    super(message);
    this.name = "DuplicateRegistrationError";
    this.details = details;
  }
}

export class TeamMemberNotFoundError extends Error {
  statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = "TeamMemberNotFoundError";
  }
}

export class RegistrationNotFoundError extends Error {
  statusCode = 404;
  constructor(message = "Registration not found") {
    super(message);
    this.name = "RegistrationNotFoundError";
  }
}

export class CancellationUnavailableError extends Error {
  statusCode = 409;
  constructor(message = "Registration cancellation is no longer available") {
    super(message);
    this.name = "CancellationUnavailableError";
  }
}

export async function registerForEvent(
  slug: string,
  user: { id: string; email: string | null; roles: RoleName[] },
  input: RegisterEventInput
) {
  try {
    return await prisma.$transaction(async (tx) => {
    // 1. Load event
    const event = await tx.event.findUnique({
      where: { slug },
      include: {
        series: true,
      },
    });

    if (!event || event.status === EventStatus.DRAFT) {
      throw new EventNotFoundError();
    }

    // 2. Validate status & registration window
    const now = new Date();
    if (event.status !== EventStatus.REGISTRATION_OPEN) {
      throw new RegistrationClosedError("REGISTRATION_CLOSED");
    }

    if (event.registrationDeadline && now > event.registrationDeadline) {
      throw new RegistrationClosedError("REGISTRATION_CLOSED");
    }

    // 3. Check Eligibility
    if (event.eligibility === "MEMBERS_ONLY") {
      if (!hasRole(user.roles, RoleName.MEMBER)) {
        throw new IneligibleForEventError("This event is restricted to CoRE members");
      }
    } else if (event.eligibility === "VCET_ONLY") {
      const studentProfile = await tx.studentProfile.findUnique({
        where: { userId: user.id },
      });
      const isVcetEmail = user.email?.endsWith("@vcet.edu.in");
      if (!studentProfile && !isVcetEmail) {
        throw new IneligibleForEventError("This event is restricted to VCET students");
      }
    }

    // 4. Concurrency Guard: Lock the event row in PostgreSQL to prevent race conditions & overbooking
    await tx.$queryRaw`SELECT id FROM events WHERE id = ${event.id} FOR UPDATE`;

    // 5. Check if applicant is already registered
    const existingRegistration = await tx.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId: user.id,
        },
      },
    });

    if (
      existingRegistration &&
      existingRegistration.status === RegistrationStatus.REGISTERED
    ) {
      throw new DuplicateRegistrationError("Already registered for this event", {
        registration: {
          id: existingRegistration.id,
          passCode: existingRegistration.passCode ?? "",
          status: existingRegistration.status,
          registeredAt: existingRegistration.registeredAt,
          event: {
            id: event.id,
            slug: event.slug,
            title: event.title,
            startAt: event.startAt,
            venue: event.location,
          },
        },
      });
    }

    // 6. Handle Team validation and team members if specified
    const teamMemberUsers: Array<{ id: string; email: string | null; existingPassCode: string | null }> = [];
    if (input.team) {
      const normalizedMemberEmails = Array.from(
        new Set(
          input.team.memberEmails
            .map((e) => e.toLowerCase().trim())
            .filter((e) => e !== user.email?.toLowerCase().trim())
        )
      );

      for (const memberEmail of normalizedMemberEmails) {
        const memberUser = await tx.user.findUnique({
          where: { email: memberEmail },
          select: { id: true, email: true },
        });

        if (!memberUser) {
          throw new TeamMemberNotFoundError(
            `Team member with email ${memberEmail} was not found`
          );
        }

        // Check if member is already registered for this event
        const memberReg = await tx.eventRegistration.findUnique({
          where: {
            eventId_userId: {
              eventId: event.id,
              userId: memberUser.id,
            },
          },
        });

        if (memberReg && memberReg.status === RegistrationStatus.REGISTERED) {
          throw new DuplicateRegistrationError(
            `Team member ${memberEmail} is already registered for this event`
          );
        }

        teamMemberUsers.push({
          ...memberUser,
          existingPassCode: memberReg?.passCode ?? null,
        });
      }
    }

    // 7. Verify capacity
    const slotsNeeded = 1 + teamMemberUsers.length;
    if (event.capacity !== null && event.capacity !== undefined) {
      const currentRegisteredCount = await tx.eventRegistration.count({
        where: {
          eventId: event.id,
          status: RegistrationStatus.REGISTERED,
        },
      });

      if (currentRegisteredCount + slotsNeeded > event.capacity) {
        throw new EventCapacityReachedError(
          "Event registration capacity has been reached"
        );
      }
    }

    // 8. Create Team if provided
    let teamId: string | null = null;
    if (input.team) {
      const createdTeam = await tx.team.create({
        data: {
          eventId: event.id,
          name: input.team.name,
          leaderId: user.id,
        },
      });
      teamId = createdTeam.id;

      // Add leader to team
      await tx.teamMember.create({
        data: {
          teamId: createdTeam.id,
          userId: user.id,
          role: "LEADER",
        },
      });

      // Add other team members to team and create their registrations
      for (const tm of teamMemberUsers) {
        await tx.teamMember.create({
          data: {
            teamId: createdTeam.id,
            userId: tm.id,
            role: "MEMBER",
          },
        });

        await tx.eventRegistration.upsert({
          where: {
            eventId_userId: {
              eventId: event.id,
              userId: tm.id,
            },
          },
          update: {
            teamId: createdTeam.id,
            status: RegistrationStatus.REGISTERED,
            registeredAt: now,
            ...(tm.existingPassCode ? {} : { passCode: generatePassCode() }),
          },
          create: {
            eventId: event.id,
            userId: tm.id,
            teamId: createdTeam.id,
            passCode: generatePassCode(),
            status: RegistrationStatus.REGISTERED,
            registeredAt: now,
          },
        });
      }
    }

    // 9. Create or update registration for the user
    const passCode = existingRegistration?.passCode ?? generatePassCode();
    const registration = await tx.eventRegistration.upsert({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId: user.id,
        },
      },
      update: {
        teamId,
        passCode,
        status: RegistrationStatus.REGISTERED,
        customAnswers: (input.answers as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        registeredAt: now,
      },
      create: {
        eventId: event.id,
        userId: user.id,
        teamId,
        passCode,
        status: RegistrationStatus.REGISTERED,
        customAnswers: (input.answers as Prisma.InputJsonValue) ?? Prisma.JsonNull,
        registeredAt: now,
      },
    });

    return {
      registrationId: registration.id,
      passCode: registration.passCode,
      eventId: event.id,
      eventSlug: event.slug,
      eventTitle: event.title,
      status: registration.status,
      registeredAt: registration.registeredAt,
    };
    });
  } catch (err) {
    if (
      err instanceof DuplicateRegistrationError &&
      err.details &&
      !err.details.registration.passCode
    ) {
      const backfilledCode = generatePassCode();
      await prisma.eventRegistration.update({
        where: { id: err.details.registration.id },
        data: { passCode: backfilledCode },
      });
      err.details.registration.passCode = backfilledCode;
    }
    throw err;
  }
}

export async function cancelRegistration(
  slug: string,
  userId: string
) {
  return await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { slug },
    });

    if (!event) {
      throw new EventNotFoundError();
    }

    const now = new Date();
    if (
      event.status !== EventStatus.REGISTRATION_OPEN ||
      (event.registrationDeadline && now > event.registrationDeadline)
    ) {
      throw new CancellationUnavailableError(
        "Registration cancellation is closed for this event"
      );
    }

    const registration = await tx.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId,
        },
      },
    });

    if (
      !registration ||
      registration.status !== RegistrationStatus.REGISTERED
    ) {
      throw new RegistrationNotFoundError(
        "Active registration not found for this event"
      );
    }

    await tx.eventRegistration.update({
      where: { id: registration.id },
      data: {
        status: RegistrationStatus.CANCELLED,
      },
    });

    return {
      success: true,
      message: "Registration cancelled successfully",
    };
  });
}

const CSV_COLUMNS = [
  { key: "name", label: "name" },
  { key: "email", label: "email" },
  { key: "usn", label: "usn" },
  { key: "department", label: "department" },
  { key: "year", label: "year" },
  { key: "phone", label: "phone" },
  { key: "teamName", label: "teamName" },
  { key: "status", label: "status" },
  { key: "registeredAt", label: "registeredAt" },
];

export async function exportEventRegistrationsCsv(
  eventId: string,
  statusFilter?: RegistrationStatus
): Promise<{ csv: string; rowCount: number }> {
  const { formatCsv } = await import("@/lib/csv");

  const BATCH_SIZE = 500;
  let offset = 0;
  let hasMore = true;
  const allRows: Array<Record<string, unknown>> = [];

  while (hasMore) {
    const batch = await prisma.eventRegistration.findMany({
      where: {
        eventId,
        status: statusFilter ? statusFilter : undefined,
      },
      take: BATCH_SIZE,
      skip: offset,
      orderBy: { registeredAt: "asc" },
      select: {
        id: true,
        status: true,
        registeredAt: true,
        user: {
          select: {
            name: true,
            email: true,
            studentProfile: {
              select: {
                usn: true,
                department: true,
                year: true,
                phone: true,
              },
            },
          },
        },
        team: {
          select: {
            name: true,
          },
        },
      },
    });

    for (const reg of batch) {
      allRows.push({
        name: reg.user.name || "",
        email: reg.user.email || "",
        usn: reg.user.studentProfile?.usn || "",
        department: reg.user.studentProfile?.department || "",
        year: reg.user.studentProfile?.year ? String(reg.user.studentProfile.year) : "",
        phone: reg.user.studentProfile?.phone || "",
        teamName: reg.team?.name || "",
        status: reg.status,
        registeredAt: reg.registeredAt.toISOString(),
      });
    }

    if (batch.length < BATCH_SIZE) {
      hasMore = false;
    } else {
      offset += BATCH_SIZE;
    }
  }

  const csv = formatCsv(CSV_COLUMNS, allRows);
  return { csv, rowCount: allRows.length };
}
