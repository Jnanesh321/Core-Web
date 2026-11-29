import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { EventStatus, RegistrationStatus, RoleName } from "@prisma/client";
import { getServerSession } from "next-auth";
import { POST as createEventHandler } from "@/app/api/admin/events/route";
import { PATCH as updateEventStatusHandler } from "@/app/api/admin/events/[id]/status/route";
import { POST as registerHandler } from "@/app/api/events/[slug]/register/route";
import { DELETE as cancelHandler } from "@/app/api/events/[slug]/register/route";
import { GET as exportCsvHandler } from "@/app/api/events/[slug]/registrations/export/route";
import { GET as meRegistrationsHandler } from "@/app/api/me/registrations/route";
import { POST as applyMembershipHandler } from "@/app/api/membership/apply/route";
import { PATCH as reviewApplicationHandler } from "@/app/api/admin/applications/[id]/route";
import { GET as getPeopleHandler } from "@/app/api/people/route";
import { GET as getPersonDetailHandler } from "@/app/api/people/[id]/route";
import { NextRequest } from "next/server";

vi.mock("next-auth", async () => {
  const actual = await vi.importActual("next-auth");
  return {
    ...actual,
    getServerSession: vi.fn(),
  };
});

describe("Phase 3 — Cross-Feature Integration Suite", () => {
  let admin: any;
  let studentAlice: any;
  let studentBob: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Clean up
    await prisma.auditLog.deleteMany();
    await prisma.teamMember.deleteMany();
    await prisma.team.deleteMany();
    await prisma.eventRegistration.deleteMany();
    await prisma.eventScheduleItem.deleteMany();
    await prisma.eventRule.deleteMany();
    await prisma.eventOrganizer.deleteMany();
    await prisma.event.deleteMany({
      where: { slug: "cross-hackathon-2026" },
    });
    await prisma.memberSkill.deleteMany();
    await prisma.member.deleteMany({
      where: {
        username: { startsWith: "alice_vcet" },
      },
    });
    await prisma.membershipApplication.deleteMany();
    await prisma.studentProfile.deleteMany({
      where: {
        usn: { in: ["4VP22CS100", "4VP22CS101"] },
      },
    });
    await prisma.userRole.deleteMany({
      where: {
        user: {
          email: {
            in: [
              "admin.xf@vcet.edu.in",
              "alice.xf@vcet.edu.in",
              "bob.xf@vcet.edu.in",
            ],
          },
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            "admin.xf@vcet.edu.in",
            "alice.xf@vcet.edu.in",
            "bob.xf@vcet.edu.in",
          ],
        },
      },
    });

    // Create users
    admin = await prisma.user.create({
      data: {
        name: "Admin XF",
        email: "admin.xf@vcet.edu.in",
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

    studentAlice = await prisma.user.create({
      data: {
        name: "Alice VCET",
        email: "alice.xf@vcet.edu.in",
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

    studentBob = await prisma.user.create({
      data: {
        name: "Bob VCET",
        email: "bob.xf@vcet.edu.in",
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
  });

  it("Cross-Feature A & D: Admin creates event (#44), transitions status (#44), Alice registers (#6), exports to CSV (#7)", async () => {
    // 1. Admin creates event in DRAFT status
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: admin.id, email: admin.email, roles: [RoleName.ADMIN] },
      expires: "2099-01-01",
    });

    const startAt = new Date(Date.now() + 86400000 * 5).toISOString();
    const endAt = new Date(Date.now() + 86400000 * 6).toISOString();

    const createReq = new NextRequest("http://localhost:3000/api/admin/events", {
      method: "POST",
      body: JSON.stringify({
        title: "Cross Hackathon 2026",
        slug: "cross-hackathon-2026",
        startAt,
        endAt,
        capacity: 10,
        schedule: [
          {
            title: "Opening Ceremony",
            startTime: startAt,
            endTime: endAt,
          },
        ],
        rules: [{ rule: "Rule 1: Bring hardware", order: 1 }],
      }),
    });

    const createRes = await createEventHandler(createReq);
    expect(createRes.status).toBe(201);
    const createdEvent = (await createRes.json()).data;
    expect(createdEvent.status).toBe(EventStatus.DRAFT);

    // 2. Alice tries to register while DRAFT -> should get 404
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: studentAlice.id,
        email: studentAlice.email,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    const regDraftReq = new NextRequest(
      "http://localhost:3000/api/events/cross-hackathon-2026/register",
      { method: "POST", body: JSON.stringify({}) }
    );
    const regDraftRes = await registerHandler(regDraftReq, {
      params: { slug: "cross-hackathon-2026" },
    });
    expect(regDraftRes.status).toBe(404);

    // 3. Admin transitions status: DRAFT -> REGISTRATION_OPEN
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: admin.id, email: admin.email, roles: [RoleName.ADMIN] },
      expires: "2099-01-01",
    });

    const statusReq = new NextRequest(
      `http://localhost:3000/api/admin/events/${createdEvent.id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status: EventStatus.REGISTRATION_OPEN }),
      }
    );
    const statusRes = await updateEventStatusHandler(statusReq, {
      params: { id: createdEvent.id },
    });
    expect(statusRes.status).toBe(200);

    // 4. Alice registers with team (Alice + Bob)
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: studentAlice.id,
        email: studentAlice.email,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    const regTeamReq = new NextRequest(
      "http://localhost:3000/api/events/cross-hackathon-2026/register",
      {
        method: "POST",
        body: JSON.stringify({
          answers: { track: "Web3" },
          team: {
            name: "=HYPERLINK_TEAM", // Test formula injection
            memberEmails: [studentBob.email],
          },
        }),
      }
    );
    const regTeamRes = await registerHandler(regTeamReq, {
      params: { slug: "cross-hackathon-2026" },
    });
    expect(regTeamRes.status).toBe(201);

    // 5. Admin exports CSV (#7) and verifies team, members, and formula injection protection
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: admin.id, email: admin.email, roles: [RoleName.ADMIN] },
      expires: "2099-01-01",
    });

    const exportReq = new NextRequest(
      "http://localhost:3000/api/events/cross-hackathon-2026/registrations/export"
    );
    const exportRes = await exportCsvHandler(exportReq, {
      params: { slug: "cross-hackathon-2026" },
    });

    expect(exportRes.status).toBe(200);
    const csv = await exportRes.text();

    expect(csv).toContain("Alice VCET");
    expect(csv).toContain("Bob VCET");
    // Verifies formula injection neutralization in teamName
    expect(csv).toContain("'=HYPERLINK_TEAM");
  });

  it("Cross-Feature B: Registration (#6) hydrates Dashboard (#45) and reflects Cancellation", async () => {
    // 1. Create open event
    const event = await prisma.event.create({
      data: {
        title: "Cross Hackathon 2026",
        slug: "cross-hackathon-2026",
        location: "Main Stage",
        startAt: new Date(Date.now() + 86400000 * 5),
        endAt: new Date(Date.now() + 86400000 * 6),
        status: EventStatus.REGISTRATION_OPEN,
      },
    });

    // 2. Alice registers
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: studentAlice.id,
        email: studentAlice.email,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    const regReq = new NextRequest(
      "http://localhost:3000/api/events/cross-hackathon-2026/register",
      { method: "POST", body: JSON.stringify({}) }
    );
    const regRes = await registerHandler(regReq, {
      params: { slug: "cross-hackathon-2026" },
    });
    expect(regRes.status).toBe(201);

    // 3. Alice checks GET /api/me/registrations -> sees registered event
    const dashRes = await meRegistrationsHandler();
    expect(dashRes.status).toBe(200);
    const myRegistrations = await dashRes.json();
    expect(myRegistrations.length).toBe(1);
    expect(myRegistrations[0].event.slug).toBe("cross-hackathon-2026");
    expect(myRegistrations[0].event.venue).toBe("Main Stage");
    expect(myRegistrations[0].status).toBe(RegistrationStatus.REGISTERED);

    // Bob checks dashboard -> sees 0 registrations (isolation)
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: studentBob.id,
        email: studentBob.email,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });
    const bobDashRes = await meRegistrationsHandler();
    const bobList = await bobDashRes.json();
    expect(bobList.length).toBe(0);

    // 4. Alice cancels registration
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: studentAlice.id,
        email: studentAlice.email,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    const cancelReq = new NextRequest(
      "http://localhost:3000/api/events/cross-hackathon-2026/register",
      { method: "DELETE" }
    );
    const cancelRes = await cancelHandler(cancelReq, {
      params: { slug: "cross-hackathon-2026" },
    });
    expect(cancelRes.status).toBe(200);

    // 5. Dashboard reflects cancellation
    const dashAfterCancel = await meRegistrationsHandler();
    const updatedList = await dashAfterCancel.json();
    expect(updatedList[0].status).toBe(RegistrationStatus.CANCELLED);
  });

  it("Cross-Feature C: Membership Application (#10) -> Admin Approval (#10) -> Member appears in People Directory (#8)", async () => {
    // 1. Alice applies for membership
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: studentAlice.id,
        email: studentAlice.email,
        name: studentAlice.name,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    const applyReq = new NextRequest("http://localhost:3000/api/membership/apply", {
      method: "POST",
      body: JSON.stringify({
        usn: "4VP22CS100",
        department: "CSE",
        year: 2,
        interests: ["Robotics"],
        skills: ["Rust", "C++"],
        motivation: "Excited to join the research lab.",
      }),
    });
    const applyRes = await applyMembershipHandler(applyReq);
    expect(applyRes.status).toBe(201);
    const appData = (await applyRes.json()).data;

    // 2. Admin approves application
    vi.mocked(getServerSession).mockResolvedValue({
      user: { id: admin.id, email: admin.email, roles: [RoleName.ADMIN] },
      expires: "2099-01-01",
    });

    const reviewReq = new NextRequest(
      `http://localhost:3000/api/admin/applications/${appData.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          decision: "APPROVE",
          note: "Welcome to CoRE!",
        }),
      }
    );
    const reviewRes = await reviewApplicationHandler(reviewReq, {
      params: { id: appData.id },
    });
    expect(reviewRes.status).toBe(200);

    // 3. Verify Alice now appears in the Public People Directory (#8)
    const peopleReq = new NextRequest("http://localhost:3000/api/people?search=Alice");
    const peopleRes = await getPeopleHandler(peopleReq);
    expect(peopleRes.status).toBe(200);
    const peopleList = await peopleRes.json();

    const aliceItem = peopleList.items.find((m: any) => m.name === "Alice VCET");
    expect(aliceItem).toBeDefined();
    expect(aliceItem.skills).toContain("Rust");
    expect(aliceItem.skills).toContain("C++");

    // 4. Verify Alice's public profile strictly protects private info (#8)
    const detailReq = new NextRequest(
      `http://localhost:3000/api/people/${aliceItem.username}`
    );
    const detailRes = await getPersonDetailHandler(detailReq, {
      params: { id: aliceItem.username },
    });
    expect(detailRes.status).toBe(200);
    const detailBody = await detailRes.json();

    const serialized = JSON.stringify(detailBody);
    expect(serialized).not.toContain("4VP22CS100"); // USN must NOT leak
    expect(serialized).not.toContain("passwordHash");
    expect(serialized).not.toContain("adminNotes");
    expect(serialized).not.toContain("Welcome to CoRE!");
  });
});
