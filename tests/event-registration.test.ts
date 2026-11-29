import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { EventStatus, RegistrationStatus, RoleName } from "@prisma/client";
import { getServerSession } from "next-auth";
import { DELETE as cancelHandler, POST as registerHandler } from "@/app/api/events/[slug]/register/route";
import { NextRequest } from "next/server";

vi.mock("next-auth", async () => {
  const actual = await vi.importActual("next-auth");
  return {
    ...actual,
    getServerSession: vi.fn(),
  };
});

describe("Issue #6 — Transactional Event Registration & Concurrency", () => {
  let event: any;
  let testUsers: any[] = [];

  beforeEach(async () => {
    vi.clearAllMocks();

    // Clean up previous event and registrations
    await prisma.teamMember.deleteMany();
    await prisma.team.deleteMany();
    await prisma.eventRegistration.deleteMany({
      where: {
        event: {
          slug: { in: ["hackathon-2026", "draft-event", "closed-event"] },
        },
      },
    });
    await prisma.event.deleteMany({
      where: {
        slug: { in: ["hackathon-2026", "draft-event", "closed-event"] },
      },
    });

    // Create primary test event with capacity = 5
    event = await prisma.event.create({
      data: {
        title: "CoRE Hackathon 2026",
        slug: "hackathon-2026",
        startAt: new Date(Date.now() + 86400000 * 7),
        endAt: new Date(Date.now() + 86400000 * 8),
        registrationDeadline: new Date(Date.now() + 86400000 * 3),
        capacity: 5,
        status: EventStatus.REGISTRATION_OPEN,
      },
    });
  });

  it("POST /api/events/[slug]/register requires authentication", async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);

    const req = new NextRequest(
      "http://localhost:3000/api/events/hackathon-2026/register",
      { method: "POST", body: JSON.stringify({}) }
    );
    const res = await registerHandler(req, {
      params: { slug: "hackathon-2026" },
    });
    expect(res.status).toBe(401);
  });

  it("rejects registration for DRAFT event with 404", async () => {
    await prisma.event.create({
      data: {
        title: "Draft Workshop",
        slug: "draft-event",
        startAt: new Date(Date.now() + 86400000),
        endAt: new Date(Date.now() + 86400000 * 2),
        status: EventStatus.DRAFT,
      },
    });

    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: "student-1",
        email: "student1@vcet.edu.in",
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    const req = new NextRequest(
      "http://localhost:3000/api/events/draft-event/register",
      { method: "POST", body: JSON.stringify({}) }
    );
    const res = await registerHandler(req, {
      params: { slug: "draft-event" },
    });
    expect(res.status).toBe(404);
  });

  it("rejects registration with REGISTRATION_CLOSED (409) if status is not REGISTRATION_OPEN", async () => {
    await prisma.event.create({
      data: {
        title: "Closed Conference",
        slug: "closed-event",
        startAt: new Date(Date.now() + 86400000),
        endAt: new Date(Date.now() + 86400000 * 2),
        status: EventStatus.REGISTRATION_CLOSED,
      },
    });

    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: "student-1",
        email: "student1@vcet.edu.in",
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    const req = new NextRequest(
      "http://localhost:3000/api/events/closed-event/register",
      { method: "POST", body: JSON.stringify({}) }
    );
    const res = await registerHandler(req, {
      params: { slug: "closed-event" },
    });
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error).toBe("REGISTRATION_CLOSED");
  });

  it("allows registration and allows cancellation before deadline", async () => {
    const user = await prisma.user.create({
      data: {
        email: `reg-user-${Date.now()}@vcet.edu.in`,
        name: "Regular Student",
      },
    });

    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    // Register
    const regReq = new NextRequest(
      "http://localhost:3000/api/events/hackathon-2026/register",
      {
        method: "POST",
        body: JSON.stringify({ answers: { tShirtSize: "L" } }),
      }
    );
    const regRes = await registerHandler(regReq, {
      params: { slug: "hackathon-2026" },
    });
    expect(regRes.status).toBe(201);
    const regBody = await regRes.json();
    expect(regBody.data.status).toBe("REGISTERED");

    // Duplicate registration rejected with 409
    const dupRes = await registerHandler(regReq, {
      params: { slug: "hackathon-2026" },
    });
    expect(dupRes.status).toBe(409);

    // Cancel registration
    const cancelReq = new NextRequest(
      "http://localhost:3000/api/events/hackathon-2026/register",
      { method: "DELETE" }
    );
    const cancelRes = await cancelHandler(cancelReq, {
      params: { slug: "hackathon-2026" },
    });
    expect(cancelRes.status).toBe(200);

    // Registration status is now CANCELLED in database
    const dbReg = await prisma.eventRegistration.findUnique({
      where: {
        eventId_userId: {
          eventId: event.id,
          userId: user.id,
        },
      },
    });
    expect(dbReg?.status).toBe(RegistrationStatus.CANCELLED);
  });

  it("CONCURRENCY: 20 concurrent requests against capacity 5 results in exactly 5 201s and 15 409s", async () => {
    // Generate 20 distinct users in DB
    const timestamp = Date.now();
    const users: any[] = [];
    for (let i = 0; i < 20; i++) {
      const u = await prisma.user.create({
        data: {
          email: `concurrent_${timestamp}_${i}@vcet.edu.in`,
          name: `Concurrent User ${i}`,
        },
      });
      users.push(u);
    }

    // Launch 20 concurrent registration requests
    const results = await Promise.all(
      users.map(async (u) => {
        vi.mocked(getServerSession).mockResolvedValue({
          user: {
            id: u.id,
            email: u.email,
            name: u.name,
            roles: [RoleName.STUDENT],
          },
          expires: "2099-01-01",
        });

        const req = new NextRequest(
          "http://localhost:3000/api/events/hackathon-2026/register",
          {
            method: "POST",
            body: JSON.stringify({ answers: { candidateId: u.id } }),
          }
        );

        const res = await registerHandler(req, {
          params: { slug: "hackathon-2026" },
        });

        return {
          status: res.status,
          userId: u.id,
        };
      })
    );

    const successCount = results.filter((r) => r.status === 201).length;
    const rejectedCount = results.filter((r) => r.status === 409).length;

    expect(successCount).toBe(5);
    expect(rejectedCount).toBe(15);

    // Verify database count of REGISTERED status is strictly 5
    const totalRegistered = await prisma.eventRegistration.count({
      where: {
        eventId: event.id,
        status: RegistrationStatus.REGISTERED,
      },
    });
    expect(totalRegistered).toBe(5);
  });
});
