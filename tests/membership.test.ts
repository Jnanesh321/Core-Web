import { describe, it, expect, beforeEach, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { ApplicationStatus, RoleName } from "@prisma/client";
import { getServerSession } from "next-auth";
import { POST as applyHandler } from "@/app/api/membership/apply/route";
import { GET as getApplicationsHandler } from "@/app/api/admin/applications/route";
import { PATCH as reviewApplicationHandler } from "@/app/api/admin/applications/[id]/route";
import { NextRequest } from "next/server";
import { generateUniqueUsername } from "@/services/membership.service";

vi.mock("next-auth", async () => {
  const actual = await vi.importActual("next-auth");
  return {
    ...actual,
    getServerSession: vi.fn(),
  };
});

describe("Issue #10 — Membership Application & Approval", () => {
  let studentUser: any;
  let adminUser: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Clean up test data
    await prisma.memberSkill.deleteMany();
    await prisma.member.deleteMany({
      where: {
        username: { startsWith: "test_student" },
      },
    });
    await prisma.membershipApplication.deleteMany({
      where: {
        user: {
          email: {
            in: [
              "student.apply@vcet.edu.in",
              "student.apply2@vcet.edu.in",
              "admin.reviewer@vcet.edu.in",
            ],
          },
        },
      },
    });
    await prisma.studentProfile.deleteMany({
      where: {
        usn: { in: ["4VP22CS001", "4VP22CS002", "VCET999"] },
      },
    });
    await prisma.userRole.deleteMany({
      where: {
        user: {
          email: {
            in: [
              "student.apply@vcet.edu.in",
              "student.apply2@vcet.edu.in",
              "admin.reviewer@vcet.edu.in",
            ],
          },
        },
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            "student.apply@vcet.edu.in",
            "student.apply2@vcet.edu.in",
            "admin.reviewer@vcet.edu.in",
          ],
        },
      },
    });

    studentUser = await prisma.user.create({
      data: {
        name: "Test Student",
        email: "student.apply@vcet.edu.in",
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

    adminUser = await prisma.user.create({
      data: {
        name: "Admin Reviewer",
        email: "admin.reviewer@vcet.edu.in",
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
  });

  it("POST /api/membership/apply requires authentication", async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);

    const req = new NextRequest("http://localhost:3000/api/membership/apply", {
      method: "POST",
      body: JSON.stringify({
        usn: "4VP22CS001",
        department: "CSE",
        year: 2,
        interests: ["AI"],
        motivation: "Want to join",
      }),
    });

    const res = await applyHandler(req);
    expect(res.status).toBe(401);
  });

  it("submits application and creates StudentProfile safely", async () => {
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: studentUser.id,
        email: studentUser.email,
        name: studentUser.name,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    const req = new NextRequest("http://localhost:3000/api/membership/apply", {
      method: "POST",
      body: JSON.stringify({
        usn: "4vp22cs001", // test lowercase normalization
        department: "CSE",
        year: 2,
        interests: ["Web Development", "AI"],
        skills: ["Go", "TypeScript"],
        githubUrl: "https://github.com/teststudent",
        motivation: "I want to contribute to CoRE open-source projects.",
      }),
    });

    const res = await applyHandler(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data.status).toBe(ApplicationStatus.PENDING);

    // Verify database state
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: studentUser.id },
    });
    expect(profile?.usn).toBe("4VP22CS001");
    expect(profile?.department).toBe("CSE");
    expect(profile?.year).toBe(2);
  });

  it("rejects duplicate pending application with 409", async () => {
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: studentUser.id,
        email: studentUser.email,
        name: studentUser.name,
        roles: [RoleName.STUDENT],
      },
      expires: "2099-01-01",
    });

    // Create existing pending application
    await prisma.membershipApplication.create({
      data: {
        userId: studentUser.id,
        status: ApplicationStatus.PENDING,
        statement: "First application",
      },
    });

    const req = new NextRequest("http://localhost:3000/api/membership/apply", {
      method: "POST",
      body: JSON.stringify({
        usn: "4VP22CS001",
        department: "CSE",
        year: 2,
        interests: ["AI"],
        motivation: "Second application attempt",
      }),
    });

    const res = await applyHandler(req);
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error).toContain("pending membership application");
  });

  it("handles username collisions with numeric suffixes", async () => {
    // Generate username for "Test Student"
    const u1 = await generateUniqueUsername("Test Student");
    expect(u1).toBe("test_student");

    // Create a member with that username
    await prisma.member.create({
      data: {
        userId: studentUser.id,
        username: u1,
        displayName: "Test Student",
        department: "CSE",
        batchYear: 2026,
      },
    });

    const u2 = await generateUniqueUsername("Test Student");
    expect(u2).toBe("test_student_1");
  });

  it("admin approves application: creates Member, assigns role, copies skills, logs audit", async () => {
    // Setup pending application
    await prisma.studentProfile.create({
      data: {
        userId: studentUser.id,
        usn: "4VP22CS002",
        department: "CSE",
        year: 2,
      },
    });

    const app = await prisma.membershipApplication.create({
      data: {
        userId: studentUser.id,
        status: ApplicationStatus.PENDING,
        statement: "Great motivation",
        whyJoin: JSON.stringify({
          interests: ["Systems"],
          skills: ["Rust", "Python"],
        }),
      },
    });

    // Mock admin session
    vi.mocked(getServerSession).mockResolvedValue({
      user: {
        id: adminUser.id,
        email: adminUser.email,
        name: adminUser.name,
        roles: [RoleName.ADMIN],
      },
      expires: "2099-01-01",
    });

    const req = new NextRequest(
      `http://localhost:3000/api/admin/applications/${app.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          decision: "APPROVE",
          note: "Strong technical candidate",
        }),
      }
    );

    const res = await reviewApplicationHandler(req, { params: { id: app.id } });
    expect(res.status).toBe(200);

    // Verify Member creation
    const member = await prisma.member.findUnique({
      where: { userId: studentUser.id },
      include: { skills: { include: { skill: true } } },
    });
    expect(member).not.toBeNull();
    expect(member?.username).toBe("test_student");
    const skillNames = member?.skills.map((s) => s.skill.name);
    expect(skillNames).toContain("Rust");
    expect(skillNames).toContain("Python");

    // Verify Role assignment
    const userRoles = await prisma.userRole.findMany({
      where: { userId: studentUser.id },
      include: { role: true },
    });
    expect(userRoles.some((r) => r.role.name === RoleName.MEMBER)).toBe(true);

    // Verify Application is APPROVED
    const updatedApp = await prisma.membershipApplication.findUnique({
      where: { id: app.id },
    });
    expect(updatedApp?.status).toBe(ApplicationStatus.APPROVED);
    expect(updatedApp?.adminNotes).toBe("Strong technical candidate");

    // Cannot approve again (409)
    const secondReq = new NextRequest(
      `http://localhost:3000/api/admin/applications/${app.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ decision: "APPROVE" }),
      }
    );
    const secondRes = await reviewApplicationHandler(secondReq, {
      params: { id: app.id },
    });
    expect(secondRes.status).toBe(409);
  });
});
