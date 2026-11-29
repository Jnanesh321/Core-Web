import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { EventStatus, MembershipStatus, RegistrationStatus, RoleName } from "@prisma/client";
import { getServerSession } from "next-auth";
import { GET as meHandler } from "@/app/api/me/route";
import { GET as meRegistrationsHandler } from "@/app/api/me/registrations/route";

vi.mock("next-auth", async () => {
  const actual = await vi.importActual("next-auth");
  return {
    ...actual,
    getServerSession: vi.fn(),
  };
});

describe("Issue #45 — Current User & Registration Endpoints", () => {
  let user1: any;
  let user2: any;
  let event1: any;
  let event2: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Clean up
    await prisma.eventRegistration.deleteMany();
    await prisma.event.deleteMany({
      where: {
        slug: { in: ["dashboard-event-1", "dashboard-event-2"] },
      },
    });
    await prisma.member.deleteMany({
      where: {
        username: { in: ["me_member_user"] },
      },
    });
    await prisma.studentProfile.deleteMany({
      where: {
        usn: { in: ["4VP22CS088"] },
      },
    });
    await prisma.userRole.deleteMany({
      where: {
        user: {
          email: { in: ["me.test1@vcet.edu.in", "me.test2@vcet.edu.in"] },
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: { in: ["me.test1@vcet.edu.in", "me.test2@vcet.edu.in"] },
      },
    });

    // Create user 1 with studentProfile & memberProfile
    user1 = await prisma.user.create({
      data: {
        name: "Me User One",
        email: "me.test1@vcet.edu.in",
        passwordHash: "$argon2id$secretHashMustNotLeak",
        studentProfile: {
          create: {
            usn: "4VP22CS088",
            department: "CSE",
            year: 3,
            phone: "+919876543200",
          },
        },
        member: {
          create: {
            username: "me_member_user",
            displayName: "Me User One",
            department: "CSE",
            batchYear: 2025,
            membershipStatus: MembershipStatus.ACTIVE,
          },
        },
        roles: {
          create: {
            role: {
              connectOrCreate: {
                where: { name: RoleName.MEMBER },
                create: { name: RoleName.MEMBER },
              },
            },
          },
        },
      },
    });

    // Create user 2 without member profile
    user2 = await prisma.user.create({
      data: {
        name: "Me User Two",
        email: "me.test2@vcet.edu.in",
        passwordHash: "$argon2id$secretHashMustNotLeak",
      },
    });

    // Create events
    event1 = await prisma.event.create({
      data: {
        title: "Future Summit",
        slug: "dashboard-event-1",
        location: "Auditorium A",
        startAt: new Date(Date.now() + 86400000 * 10),
        endAt: new Date(Date.now() + 86400000 * 11),
        status: EventStatus.UPCOMING,
      },
    });

    event2 = await prisma.event.create({
      data: {
        title: "Past Workshop",
        slug: "dashboard-event-2",
        location: "Lab 3",
        startAt: new Date(Date.now() - 86400000 * 2),
        endAt: new Date(Date.now() - 86400000),
        status: EventStatus.COMPLETED,
      },
    });

    // User 1 registered for event 1 and event 2
    await prisma.eventRegistration.create({
      data: {
        eventId: event1.id,
        userId: user1.id,
        status: RegistrationStatus.REGISTERED,
      },
    });

    await prisma.eventRegistration.create({
      data: {
        eventId: event2.id,
        userId: user1.id,
        status: RegistrationStatus.ATTENDED,
      },
    });

    // User 2 registered only for event 2
    await prisma.eventRegistration.create({
      data: {
        eventId: event2.id,
        userId: user2.id,
        status: RegistrationStatus.REGISTERED,
      },
    });
  });

  describe("GET /api/me", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValue(null);
      const res = await meHandler();
      expect(res.status).toBe(401);
    });

    it("returns full profile for member and never leaks passwordHash or adminNotes", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: user1.id,
          email: user1.email,
          name: user1.name,
          roles: [RoleName.MEMBER],
        },
        expires: "2099-01-01",
      });

      const res = await meHandler();
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body.id).toBe(user1.id);
      expect(body.name).toBe("Me User One");
      expect(body.email).toBe("me.test1@vcet.edu.in");
      expect(body.roles).toContain(RoleName.MEMBER);
      expect(body.studentProfile).toEqual({
        department: "CSE",
        batch: 3,
        usn: "4VP22CS088",
      });
      expect(body.memberProfile?.username).toBe("me_member_user");

      // Verify no leak of sensitive fields
      const serialized = JSON.stringify(body);
      expect(serialized).not.toContain("passwordHash");
      expect(serialized).not.toContain("secretHashMustNotLeak");
      expect(serialized).not.toContain("adminNotes");
      expect(serialized).not.toContain("internalScore");
    });

    it("handles missing memberProfile and studentProfile gracefully", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: user2.id,
          email: user2.email,
          name: user2.name,
          roles: [RoleName.STUDENT],
        },
        expires: "2099-01-01",
      });

      const res = await meHandler();
      expect(res.status).toBe(200);
      const body = await res.json();

      expect(body.id).toBe(user2.id);
      expect(body.studentProfile).toBeNull();
      expect(body.memberProfile).toBeNull();
    });
  });

  describe("GET /api/me/registrations", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValue(null);
      const res = await meRegistrationsHandler();
      expect(res.status).toBe(401);
    });

    it("returns only registrations belonging to authenticated user sorted by startAt DESC", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: user1.id,
          email: user1.email,
          name: user1.name,
          roles: [RoleName.MEMBER],
        },
        expires: "2099-01-01",
      });

      const res = await meRegistrationsHandler();
      expect(res.status).toBe(200);
      const list = await res.json();

      expect(list.length).toBe(2);
      // Order by startAt DESC: event1 (future) should come before event2 (past)
      expect(list[0].event.slug).toBe("dashboard-event-1");
      expect(list[0].event.venue).toBe("Auditorium A");
      expect(list[1].event.slug).toBe("dashboard-event-2");
      expect(list[1].event.venue).toBe("Lab 3");
    });

    it("returns empty array when user has no registrations", async () => {
      const newUser = await prisma.user.create({
        data: {
          email: `new-${Date.now()}@vcet.edu.in`,
          name: "New Student",
        },
      });

      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: newUser.id,
          email: newUser.email,
          roles: [RoleName.STUDENT],
        },
        expires: "2099-01-01",
      });

      const res = await meRegistrationsHandler();
      expect(res.status).toBe(200);
      const list = await res.json();
      expect(Array.isArray(list)).toBe(true);
      expect(list.length).toBe(0);
    });
  });
});
