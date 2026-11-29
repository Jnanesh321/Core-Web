import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { EventStatus, RoleName } from "@prisma/client";
import { getServerSession } from "next-auth";
import { POST as createEventHandler } from "@/app/api/admin/events/route";
import { PATCH as updateEventHandler } from "@/app/api/admin/events/[id]/route";
import { PATCH as updateEventStatusHandler } from "@/app/api/admin/events/[id]/status/route";
import { NextRequest } from "next/server";
import { EVENT_STATUS_TRANSITIONS, validateStatusTransition } from "@/services/admin-event.service";

vi.mock("next-auth", async () => {
  const actual = await vi.importActual("next-auth");
  return {
    ...actual,
    getServerSession: vi.fn(),
  };
});

describe("Issue #44 — Admin Event Management & Lifecycle", () => {
  let adminUser: any;
  let studentUser: any;
  let organizerUser: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Clean up
    await prisma.eventScheduleItem.deleteMany();
    await prisma.eventRule.deleteMany();
    await prisma.eventOrganizer.deleteMany();
    await prisma.event.deleteMany({
      where: {
        slug: {
          in: ["admin-test-event", "slug-clash-event", "lifecycle-event"],
        },
      },
    });
    await prisma.userRole.deleteMany({
      where: {
        user: {
          email: {
            in: [
              "admin.events@vcet.edu.in",
              "student.events@vcet.edu.in",
              "organizer.events@vcet.edu.in",
            ],
          },
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            "admin.events@vcet.edu.in",
            "student.events@vcet.edu.in",
            "organizer.events@vcet.edu.in",
          ],
        },
      },
    });

    adminUser = await prisma.user.create({
      data: {
        name: "Admin Events User",
        email: "admin.events@vcet.edu.in",
        roles: {
          create: {
            role: {
              connectOrCreate: {
                where: { name: RoleName.ADMIN },
                create: { name: RoleName.ADMIN },
              },
            },
          },
        },
      },
    });

    studentUser = await prisma.user.create({
      data: {
        name: "Student User",
        email: "student.events@vcet.edu.in",
        roles: {
          create: {
            role: {
              connectOrCreate: {
                where: { name: RoleName.STUDENT },
                create: { name: RoleName.STUDENT },
              },
            },
          },
        },
      },
    });

    organizerUser = await prisma.user.create({
      data: {
        name: "Organizer User",
        email: "organizer.events@vcet.edu.in",
        roles: {
          create: {
            role: {
              connectOrCreate: {
                where: { name: RoleName.EVENT_ORGANIZER },
                create: { name: RoleName.EVENT_ORGANIZER },
              },
            },
          },
        },
      },
    });
  });

  describe("RBAC Authorization", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValue(null);
      const req = new NextRequest("http://localhost:3000/api/admin/events", {
        method: "POST",
        body: JSON.stringify({}),
      });
      const res = await createEventHandler(req);
      expect(res.status).toBe(401);
    });

    it("returns 403 when user is only STUDENT", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: studentUser.id,
          email: studentUser.email,
          roles: [RoleName.STUDENT],
        },
        expires: "2099-01-01",
      });

      const req = new NextRequest("http://localhost:3000/api/admin/events", {
        method: "POST",
        body: JSON.stringify({}),
      });
      const res = await createEventHandler(req);
      expect(res.status).toBe(403);
    });
  });

  describe("Event Creation & Validation (POST /api/admin/events)", () => {
    it("creates event with schedule and rules atomically", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: adminUser.id,
          email: adminUser.email,
          roles: [RoleName.ADMIN],
        },
        expires: "2099-01-01",
      });

      const startAt = new Date(Date.now() + 86400000).toISOString();
      const endAt = new Date(Date.now() + 86400000 * 2).toISOString();
      const regDeadline = new Date(Date.now() + 86400000 * 1.5).toISOString();

      const req = new NextRequest("http://localhost:3000/api/admin/events", {
        method: "POST",
        body: JSON.stringify({
          title: "Admin Test Event",
          slug: "admin-test-event",
          location: "Seminar Hall",
          startAt,
          endAt,
          registrationDeadline: regDeadline,
          capacity: 50,
          schedule: [
            {
              title: "Keynote",
              startTime: startAt,
              endTime: endAt,
              speaker: "Guest Speaker",
            },
          ],
          rules: [{ rule: "Rule 1: Bring laptops", order: 1 }],
        }),
      });

      const res = await createEventHandler(req);
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.data.slug).toBe("admin-test-event");
      expect(body.data.status).toBe(EventStatus.DRAFT);
      expect(body.data.schedule.length).toBe(1);
      expect(body.data.rules.length).toBe(1);
    });

    it("rejects duplicate slug with 409", async () => {
      await prisma.event.create({
        data: {
          title: "Existing Event",
          slug: "slug-clash-event",
          startAt: new Date(Date.now() + 86400000),
          endAt: new Date(Date.now() + 86400000 * 2),
        },
      });

      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: adminUser.id,
          email: adminUser.email,
          roles: [RoleName.ADMIN],
        },
        expires: "2099-01-01",
      });

      const req = new NextRequest("http://localhost:3000/api/admin/events", {
        method: "POST",
        body: JSON.stringify({
          title: "Another Event",
          slug: "slug-clash-event",
          startAt: new Date(Date.now() + 86400000).toISOString(),
          endAt: new Date(Date.now() + 86400000 * 2).toISOString(),
        }),
      });

      const res = await createEventHandler(req);
      expect(res.status).toBe(409);
    });

    it("rejects invalid date windows (endAt <= startAt)", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: adminUser.id,
          email: adminUser.email,
          roles: [RoleName.ADMIN],
        },
        expires: "2099-01-01",
      });

      const now = new Date();
      const past = new Date(now.getTime() - 10000);

      const req = new NextRequest("http://localhost:3000/api/admin/events", {
        method: "POST",
        body: JSON.stringify({
          title: "Invalid Dates",
          slug: "invalid-dates",
          startAt: now.toISOString(),
          endAt: past.toISOString(),
        }),
      });

      const res = await createEventHandler(req);
      expect(res.status).toBe(400);
    });
  });

  describe("Event Updates & Atomic Replacements (PATCH /api/admin/events/[id])", () => {
    it("replaces schedule and rules atomically when provided", async () => {
      const event = await prisma.event.create({
        data: {
          title: "Initial Event",
          slug: "admin-test-event",
          startAt: new Date(Date.now() + 86400000),
          endAt: new Date(Date.now() + 86400000 * 2),
          schedule: {
            create: [
              {
                title: "Old Item",
                startTime: new Date(Date.now() + 86400000),
                endTime: new Date(Date.now() + 86400000 + 3600000),
              },
            ],
          },
        },
      });

      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: organizerUser.id,
          email: organizerUser.email,
          roles: [RoleName.EVENT_ORGANIZER],
        },
        expires: "2099-01-01",
      });

      const newStart = new Date(Date.now() + 86400000 * 3).toISOString();
      const newEnd = new Date(Date.now() + 86400000 * 4).toISOString();

      const req = new NextRequest(
        `http://localhost:3000/api/admin/events/${event.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            title: "Updated Title",
            schedule: [
              {
                title: "New Item A",
                startTime: newStart,
                endTime: newEnd,
              },
            ],
            rules: [{ rule: "New Rule", order: 1 }],
          }),
        }
      );

      const res = await updateEventHandler(req, { params: { id: event.id } });
      expect(res.status).toBe(200);

      // Verify schedule was replaced
      const scheduleItems = await prisma.eventScheduleItem.findMany({
        where: { eventId: event.id },
      });
      expect(scheduleItems.length).toBe(1);
      expect(scheduleItems[0].title).toBe("New Item A");
    });
  });

  describe("Lifecycle State Machine (PATCH /api/admin/events/[id]/status)", () => {
    it("follows valid transitions and rejects invalid transitions with INVALID_STATUS_TRANSITION (400)", async () => {
      const event = await prisma.event.create({
        data: {
          title: "Lifecycle Event",
          slug: "lifecycle-event",
          startAt: new Date(Date.now() + 86400000),
          endAt: new Date(Date.now() + 86400000 * 2),
          status: EventStatus.DRAFT,
        },
      });

      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: adminUser.id,
          email: adminUser.email,
          roles: [RoleName.ADMIN],
        },
        expires: "2099-01-01",
      });

      // Invalid transition: DRAFT -> COMPLETED
      const invalidReq = new NextRequest(
        `http://localhost:3000/api/admin/events/${event.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: EventStatus.COMPLETED }),
        }
      );
      const invalidRes = await updateEventStatusHandler(invalidReq, {
        params: { id: event.id },
      });
      expect(invalidRes.status).toBe(400);
      const invalidBody = await invalidRes.json();
      expect(invalidBody.error).toBe("INVALID_STATUS_TRANSITION");

      // Valid transition: DRAFT -> REGISTRATION_OPEN
      const validReq = new NextRequest(
        `http://localhost:3000/api/admin/events/${event.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: EventStatus.REGISTRATION_OPEN }),
        }
      );
      const validRes = await updateEventStatusHandler(validReq, {
        params: { id: event.id },
      });
      expect(validRes.status).toBe(200);
      const validBody = await validRes.json();
      expect(validBody.data.status).toBe(EventStatus.REGISTRATION_OPEN);
    });

    it("verifies state machine transitions completeness", () => {
      // DRAFT -> UPCOMING, REGISTRATION_OPEN
      expect(EVENT_STATUS_TRANSITIONS[EventStatus.DRAFT]).toContain(
        EventStatus.UPCOMING
      );
      expect(EVENT_STATUS_TRANSITIONS[EventStatus.DRAFT]).toContain(
        EventStatus.REGISTRATION_OPEN
      );

      // ARCHIVED has no allowed transitions
      expect(EVENT_STATUS_TRANSITIONS[EventStatus.ARCHIVED].length).toBe(0);
      expect(() =>
        validateStatusTransition(EventStatus.ARCHIVED, EventStatus.UPCOMING)
      ).toThrow();
    });
  });
});
