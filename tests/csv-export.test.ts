import { describe, it, expect, beforeEach, vi } from "vitest";
import { formatCsv, sanitizeCsvCell } from "@/lib/csv";
import { prisma } from "@/lib/prisma";
import { EventStatus, RegistrationStatus, RoleName } from "@prisma/client";
import { getServerSession } from "next-auth";
import { GET as exportHandler } from "@/app/api/events/[slug]/registrations/export/route";
import { NextRequest } from "next/server";

vi.mock("next-auth", async () => {
  const actual = await vi.importActual("next-auth");
  return {
    ...actual,
    getServerSession: vi.fn(),
  };
});

describe("Issue #7 — Organizer Attendee CSV Export & Security", () => {
  describe("CSV Sanitization & Formula Injection Protection", () => {
    it("neutralizes formula triggers (=, +, -, @) with a single quote", () => {
      expect(sanitizeCsvCell("=1+1")).toBe("'=1+1");
      expect(sanitizeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
      expect(sanitizeCsvCell("-500")).toBe("'-500");
      expect(sanitizeCsvCell("@SUM(A1:A10)")).toBe("'@SUM(A1:A10)");
    });

    it("escapes quotes, commas, and newlines properly", () => {
      expect(sanitizeCsvCell('John "The Coder"')).toBe('"John ""The Coder"""');
      expect(sanitizeCsvCell("CSE, VCET")).toBe('"CSE, VCET"');
      expect(sanitizeCsvCell("Line1\nLine2")).toBe('"Line1\nLine2"');
    });

    it("formats multiple columns and rows correctly", () => {
      const columns = [
        { key: "name", label: "Name" },
        { key: "score", label: "Score" },
      ];
      const rows = [
        { name: "Alice", score: 95 },
        { name: '=HYPERLINK("evil.com")', score: 100 },
      ];

      const csv = formatCsv(columns, rows);
      const lines = csv.split("\r\n");

      expect(lines[0]).toBe("Name,Score");
      expect(lines[1]).toBe("Alice,95");
      expect(lines[2]).toBe("\"'=HYPERLINK(\"\"evil.com\"\")\",100");
    });
  });

  describe("GET /api/events/[slug]/registrations/export Route", () => {
    let event: any;
    let organizerUser: any;
    let studentUser: any;
    let adminUser: any;

    beforeEach(async () => {
      vi.clearAllMocks();

      // Clean up previous event and data
      await prisma.auditLog.deleteMany({
        where: { action: "REGISTRATIONS_EXPORTED" },
      });
      await prisma.eventRegistration.deleteMany();
      await prisma.eventOrganizer.deleteMany();
      await prisma.event.deleteMany({
        where: { slug: "workshop-csv-test" },
      });
      await prisma.studentProfile.deleteMany({
        where: { usn: "4VP22CS010" },
      });
      await prisma.userRole.deleteMany({
        where: {
          user: {
            email: {
              in: [
                "organizer.csv@vcet.edu.in",
                "student.csv@vcet.edu.in",
                "admin.csv@vcet.edu.in",
              ],
            },
          },
        },
      });
      await prisma.user.deleteMany({
        where: {
          email: {
            in: [
              "organizer.csv@vcet.edu.in",
              "student.csv@vcet.edu.in",
              "admin.csv@vcet.edu.in",
            ],
          },
        },
      });

      // Create test users
      organizerUser = await prisma.user.create({
        data: {
          name: "Organizer User",
          email: "organizer.csv@vcet.edu.in",
        },
      });

      studentUser = await prisma.user.create({
        data: {
          name: "Regular Student",
          email: "student.csv@vcet.edu.in",
          studentProfile: {
            create: {
              usn: "4VP22CS010",
              department: "CSE",
              year: 2,
              phone: "+919876543299",
            },
          },
        },
      });

      adminUser = await prisma.user.create({
        data: {
          name: "Admin User",
          email: "admin.csv@vcet.edu.in",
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

      // Create test event
      event = await prisma.event.create({
        data: {
          title: "CSV Workshop Test",
          slug: "workshop-csv-test",
          startAt: new Date(Date.now() + 86400000),
          endAt: new Date(Date.now() + 86400000 * 2),
          status: EventStatus.REGISTRATION_OPEN,
          organizers: {
            create: {
              userId: organizerUser.id,
              role: "LEAD_ORGANIZER",
            },
          },
        },
      });

      // Register student to event
      await prisma.eventRegistration.create({
        data: {
          eventId: event.id,
          userId: studentUser.id,
          status: RegistrationStatus.REGISTERED,
        },
      });
    });

    it("returns 401 when not authenticated", async () => {
      vi.mocked(getServerSession).mockResolvedValue(null);

      const req = new NextRequest(
        "http://localhost:3000/api/events/workshop-csv-test/registrations/export"
      );
      const res = await exportHandler(req, {
        params: { slug: "workshop-csv-test" },
      });
      expect(res.status).toBe(401);
    });

    it("returns 403 when authenticated as unauthorized student", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: studentUser.id,
          email: studentUser.email,
          roles: [RoleName.STUDENT],
        },
        expires: "2099-01-01",
      });

      const req = new NextRequest(
        "http://localhost:3000/api/events/workshop-csv-test/registrations/export"
      );
      const res = await exportHandler(req, {
        params: { slug: "workshop-csv-test" },
      });
      expect(res.status).toBe(403);
    });

    it("allows assigned event organizer to export CSV and records audit log without PII", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: organizerUser.id,
          email: organizerUser.email,
          roles: [RoleName.STUDENT],
        },
        expires: "2099-01-01",
      });

      const req = new NextRequest(
        "http://localhost:3000/api/events/workshop-csv-test/registrations/export?status=REGISTERED"
      );
      const res = await exportHandler(req, {
        params: { slug: "workshop-csv-test" },
      });

      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
      expect(res.headers.get("Content-Disposition")).toContain(
        'attachment; filename="registrations-workshop-csv-test.csv"'
      );

      const csvContent = await res.text();
      expect(csvContent).toContain("name,email,usn,department,year,phone,teamName,status,registeredAt");
      expect(csvContent).toContain("Regular Student");
      expect(csvContent).toContain("student.csv@vcet.edu.in");
      expect(csvContent).toContain("4VP22CS010");

      // Verify Audit Log
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          action: "REGISTRATIONS_EXPORTED",
          entityId: event.id,
        },
      });

      expect(auditLog).not.toBeNull();
      expect(auditLog?.actorId).toBe(organizerUser.id);
      const afterJson = JSON.stringify(auditLog?.after);
      expect(afterJson).toContain('"rowCount":1');
      // Verify no PII is logged in audit log
      expect(afterJson).not.toContain("4VP22CS010");
      expect(afterJson).not.toContain("student.csv@vcet.edu.in");
      expect(afterJson).not.toContain("+919876543299");
    });

    it("allows ADMIN to export CSV even if not explicitly assigned as organizer", async () => {
      vi.mocked(getServerSession).mockResolvedValue({
        user: {
          id: adminUser.id,
          email: adminUser.email,
          roles: [RoleName.ADMIN],
        },
        expires: "2099-01-01",
      });

      const req = new NextRequest(
        "http://localhost:3000/api/events/workshop-csv-test/registrations/export"
      );
      const res = await exportHandler(req, {
        params: { slug: "workshop-csv-test" },
      });

      expect(res.status).toBe(200);
    });
  });
});
