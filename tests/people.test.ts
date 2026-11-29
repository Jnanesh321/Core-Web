import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { MembershipStatus, RoleName } from "@prisma/client";
import { getPublicMembers, getPublicMemberByUsername } from "@/services/member.service";
import { GET as getPeopleHandler } from "@/app/api/people/route";
import { GET as getPersonHandler } from "@/app/api/people/[id]/route";
import { NextRequest } from "next/server";

describe("Issue #8 — Public People Directory", () => {
  let userActive: any;
  let userAlumni: any;
  let userInactive: any;
  let memberActive: any;
  let memberAlumni: any;
  let memberInactive: any;

  beforeEach(async () => {
    // Clean up test data
    await prisma.memberSkill.deleteMany();
    await prisma.memberLink.deleteMany();
    await prisma.projectContributor.deleteMany();
    await prisma.achievementMember.deleteMany();
    await prisma.member.deleteMany({
      where: {
        username: { in: ["alice_active", "bob_alumni", "charlie_inactive"] },
      },
    });
    await prisma.studentProfile.deleteMany({
      where: {
        usn: { in: ["4VP21CS091", "4VP21CS092", "4VP21CS093"] },
      },
    });
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            "alice.active@vcet.edu.in",
            "bob.alumni@vcet.edu.in",
            "charlie.inactive@vcet.edu.in",
          ],
        },
      },
    });

    // Create test skill
    const skillTs = await prisma.skill.upsert({
      where: { name: "TypeScript" },
      update: {},
      create: { name: "TypeScript", category: "Languages" },
    });
    const skillGo = await prisma.skill.upsert({
      where: { name: "Go" },
      update: {},
      create: { name: "Go", category: "Languages" },
    });

    // Create Active Member
    userActive = await prisma.user.create({
      data: {
        email: "alice.active@vcet.edu.in",
        name: "Alice Active",
        passwordHash: "$argon2id$secretHash",
        studentProfile: {
          create: {
            usn: "4VP21CS091",
            phone: "+919876543211",
            department: "CSE",
            year: 3,
          },
        },
      },
    });

    memberActive = await prisma.member.create({
      data: {
        userId: userActive.id,
        username: "alice_active",
        displayName: "Alice Active",
        department: "CSE",
        batchYear: 2025,
        membershipStatus: MembershipStatus.ACTIVE,
        showEmail: true,
        bio: "Passionate about full-stack systems",
        skills: {
          create: [
            { skillId: skillTs.id, proficiency: "Advanced" },
            { skillId: skillGo.id, proficiency: "Intermediate" },
          ],
        },
      },
    });

    // Create Alumni Member (showEmail = false)
    userAlumni = await prisma.user.create({
      data: {
        email: "bob.alumni@vcet.edu.in",
        name: "Bob Alumni",
        passwordHash: "$argon2id$secretHash",
        studentProfile: {
          create: {
            usn: "4VP21CS092",
            phone: "+919876543212",
            department: "ECE",
            year: 4,
          },
        },
      },
    });

    memberAlumni = await prisma.member.create({
      data: {
        userId: userAlumni.id,
        username: "bob_alumni",
        displayName: "Bob Alumni",
        department: "ECE",
        batchYear: 2023,
        membershipStatus: MembershipStatus.ALUMNI,
        showEmail: false,
        bio: "Alumni working in embedded systems",
        skills: {
          create: [{ skillId: skillGo.id, proficiency: "Expert" }],
        },
      },
    });

    // Create Inactive Member (should NEVER appear in directory)
    userInactive = await prisma.user.create({
      data: {
        email: "charlie.inactive@vcet.edu.in",
        name: "Charlie Inactive",
        passwordHash: "$argon2id$secretHash",
      },
    });

    memberInactive = await prisma.member.create({
      data: {
        userId: userInactive.id,
        username: "charlie_inactive",
        displayName: "Charlie Inactive",
        department: "ISE",
        batchYear: 2024,
        membershipStatus: MembershipStatus.INACTIVE,
        showEmail: true,
      },
    });
  });

  it("returns only ACTIVE and ALUMNI members, excluding INACTIVE", async () => {
    const result = await getPublicMembers({ limit: 20 });
    const usernames = result.items.map((m) => m.username);

    expect(usernames).toContain("alice_active");
    expect(usernames).toContain("bob_alumni");
    expect(usernames).not.toContain("charlie_inactive");
  });

  it("filters correctly by skill and year", async () => {
    const tsResult = await getPublicMembers({ skill: "TypeScript", limit: 20 });
    expect(tsResult.items.some((m) => m.username === "alice_active")).toBe(true);
    expect(tsResult.items.some((m) => m.username === "bob_alumni")).toBe(false);

    const yearResult = await getPublicMembers({ year: 2023, limit: 20 });
    expect(yearResult.items.some((m) => m.username === "bob_alumni")).toBe(true);
    expect(yearResult.items.some((m) => m.username === "alice_active")).toBe(false);
  });

  it("performs case-insensitive search by name", async () => {
    const searchResult = await getPublicMembers({ search: "alice", limit: 20 });
    expect(searchResult.items.length).toBeGreaterThanOrEqual(1);
    expect(searchResult.items[0].name).toBe("Alice Active");
  });

  it("enforces strict privacy and never exposes forbidden fields", async () => {
    const detail = await getPublicMemberByUsername("alice_active");
    expect(detail).not.toBeNull();

    const serialized = JSON.stringify(detail);

    // Forbidden keys verification
    expect(serialized).not.toContain("passwordHash");
    expect(serialized).not.toContain("4VP21CS091"); // USN
    expect(serialized).not.toContain("9876543211"); // Phone
    expect(serialized).not.toContain("adminNotes");
    expect(serialized).not.toContain("internalScore");
    expect(serialized).not.toContain("attendance");

    // Email permitted because showEmail is true
    expect(detail?.email).toBe("alice.active@vcet.edu.in");

    // For Bob Alumni, showEmail is false
    const alumniDetail = await getPublicMemberByUsername("bob_alumni");
    expect(alumniDetail?.email).toBeNull();
    const serializedAlumni = JSON.stringify(alumniDetail);
    expect(serializedAlumni).not.toContain("bob.alumni@vcet.edu.in");
  });

  it("returns 404 for non-existent or inactive members", async () => {
    const missing = await getPublicMemberByUsername("nonexistent_user");
    expect(missing).toBeNull();

    const inactive = await getPublicMemberByUsername("charlie_inactive");
    expect(inactive).toBeNull();
  });

  it("GET /api/people route sets Cache-Control and validates limits", async () => {
    const req = new NextRequest("http://localhost:3000/api/people?limit=10");
    const res = await getPeopleHandler(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("s-maxage=60, stale-while-revalidate");

    // Invalid limit > 50
    const badReq = new NextRequest("http://localhost:3000/api/people?limit=100");
    const badRes = await getPeopleHandler(badReq);
    expect(badRes.status).toBe(400);
  });

  it("GET /api/people/[id] returns 200 with Cache-Control for active member and 404 for inactive", async () => {
    const req = new NextRequest("http://localhost:3000/api/people/alice_active");
    const res = await getPersonHandler(req, { params: { id: "alice_active" } });

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("s-maxage=60, stale-while-revalidate");
    const body = await res.json();
    expect(body.username).toBe("alice_active");

    const reqInactive = new NextRequest("http://localhost:3000/api/people/charlie_inactive");
    const resInactive = await getPersonHandler(reqInactive, {
      params: { id: "charlie_inactive" },
    });
    expect(resInactive.status).toBe(404);
  });
});
