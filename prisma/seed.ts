
import argon2 from "argon2";
import {
  AnnouncementPriority,
  ApprovalStatus,
  EventStatus,
  MembershipStatus,
  PrismaClient,
  ProjectStatus,
  RoleName,
} from "@prisma/client";
import {
  technologySeeds,
  projectSeeds,
} from "./seed-data/projects";

const prisma = new PrismaClient();

const DEFAULT_SETTINGS_ENTRIES: {
  key: string;
  value: string;
  description: string;
}[] = [
  {
    key: "contactEmail",
    value: "core@vcetputtur.ac.in",
    description: "Official public contact email for CoRE VCET",
  },
  {
    key: "githubUrl",
    value: "https://github.com/core-vcet",
    description: "Official CoRE VCET GitHub organization URL",
  },
  {
    key: "linkedinUrl",
    value: "",
    description: "Official CoRE VCET LinkedIn URL",
  },
  {
    key: "instagramUrl",
    value: "",
    description: "Official CoRE VCET Instagram URL",
  },
  {
    key: "joinOpen",
    value: "true",
    description: "Whether student membership applications are currently open",
  },
  {
    key: "leadershipName",
    value: "CoRE Student Lead",
    description: "Featured leadership contact name",
  },
  {
    key: "leadershipRole",
    value: "President, CoRE VCET",
    description: "Featured leadership role title",
  },
  {
    key: "leadershipMessage",
    value:
      "Centre of Research Excellence (CoRE) at VCET Puttur is an active student engineering community building real-world software, AI, and hardware systems.",
    description: "Public leadership welcome message",
  },
];

export async function seedRoles() {
  const roles: { name: RoleName; description: string }[] = [
    {
      name: RoleName.STUDENT,
      description:
        "VCET student with platform access and registration capabilities",
    },
    {
      name: RoleName.MEMBER,
      description:
        "Approved CoRE member with profile and project portfolio rights",
    },
    {
      name: RoleName.EVENT_ORGANIZER,
      description:
        "Organizes and manages designated events, schedules, and attendees",
    },
    {
      name: RoleName.CONTENT_CONTRIBUTOR,
      description:
        "Manages announcements, gallery albums, and public showcases",
    },
    {
      name: RoleName.ADMIN,
      description:
        "Platform administrator with moderation and user management rights",
    },
    {
      name: RoleName.SUPER_ADMIN,
      description:
        "Full system administration, audit access, and privileged role grants",
    },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: { name: role.name, description: role.description },
    });
  }
}

export async function seedDefaultSiteSettings() {
  for (const setting of DEFAULT_SETTINGS_ENTRIES) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: {}, // Preserve customized production settings on re-runs
      create: {
        key: setting.key,
        value: setting.value,
        description: setting.description,
        isPublic: true,
      },
    });
  }
}

export async function seedBootstrapSuperAdmin() {
  const emailRaw = process.env.SEED_SUPER_ADMIN_EMAIL?.trim();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;

  if (!emailRaw || !password) {
    return;
  }

  const email = emailRaw.toLowerCase();
  const name = process.env.SEED_SUPER_ADMIN_NAME?.trim() || "CoRE Super Admin";

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name,
      passwordHash,
      emailVerified: new Date(),
    },
    select: { id: true, name: true },
  });

  const requiredRoles = await prisma.role.findMany({
    where: {
      name: { in: [RoleName.SUPER_ADMIN, RoleName.MEMBER] },
    },
    select: { id: true },
  });

  if (requiredRoles.length > 0) {
    await prisma.userRole.createMany({
      data: requiredRoles.map((r) => ({
        userId: user.id,
        roleId: r.id,
      })),
      skipDuplicates: true,
    });
  }

  await prisma.member.upsert({
    where: { userId: user.id },
    update: { membershipStatus: MembershipStatus.ACTIVE },
    create: {
      userId: user.id,
      username: "core-super-admin",
      displayName: user.name || "CoRE Super Admin",
      department: "CSE",
      batchYear: new Date().getUTCFullYear() + 1,
      membershipStatus: MembershipStatus.ACTIVE,
      joinedAt: new Date(),
    },
  });
}

// Issue #16: Seed technologies and projects using idempotent upserts
export async function seedTechnologiesAndProjects() {
  const technologyMap = new Map<string, string>();

  for (const technology of technologySeeds) {
    const record = await prisma.technology.upsert({
      where: { slug: technology.slug },
      update: { name: technology.name },
      create: technology,
      select: { id: true, slug: true },
    });

    technologyMap.set(record.slug, record.id);
  }

  for (const project of projectSeeds) {
    const {
      technologySlugs,
      status,
      approvalStatus,
      ...projectData
    } = project;

    const record = await prisma.project.upsert({
      where: { slug: project.slug },
      update: {
        ...projectData,
        status: status as ProjectStatus,
        approvalStatus: approvalStatus as ApprovalStatus,
      },
      create: {
        ...projectData,
        status: status as ProjectStatus,
        approvalStatus: approvalStatus as ApprovalStatus,
      },
      select: { id: true },
    });

    for (const technologySlug of technologySlugs) {
      const technologyId = technologyMap.get(technologySlug);

      if (!technologyId) {
        throw new Error(
          `Technology not found for slug: ${technologySlug}`,
        );
      }

      await prisma.projectTechnology.upsert({
        where: {
          projectId_technologyId: {
            projectId: record.id,
            technologyId,
          },
        },
        update: {},
        create: {
          projectId: record.id,
          technologyId,
        },
      });
    }
  }
}

export async function seedLaunchSampleContent() {
  // 1. Sample Events (deterministic slugs)
  await prisma.event.upsert({
    where: { slug: "core-hacksprint-2026" },
    update: {},
    create: {
      title: "CoRE HackSprint 2026 — 24-Hour Buildathon",
      slug: "core-hacksprint-2026",
      tagLine: "Build production systems solving real campus & regional problems.",
      description:
        "CoRE VCET's flagship 24-hour student engineering sprint at Vivekananda College of Engineering & Technology, Puttur. Teams ship full-stack web, AI, or embedded hardware prototypes.",
      location: "VCET Main Auditorium & CoRE Innovation Lab",
      isOnline: false,
      startAt: new Date("2026-12-15T09:30:00.000Z"),
      endAt: new Date("2026-12-16T09:30:00.000Z"),
      registrationDeadline: new Date("2026-12-13T18:00:00.000Z"),
      capacity: 70,
      status: EventStatus.REGISTRATION_OPEN,
      eligibility: "VCET Students (All Branches)",
    },
  });

  await prisma.event.upsert({
    where: { slug: "corexchange-systems-session" },
    update: {},
    create: {
      title: "CoRExchange: Distributed Systems & Prisma Architecture",
      slug: "corexchange-systems-session",
      tagLine: "Peer-led engineering deep dive into production backend design.",
      description:
        "Hands-on technical session covering PostgreSQL transaction safety, RBAC enforcement, and Next.js App Router architecture used in CoRE-Web.",
      location: "CSE Seminar Hall, VCET Puttur",
      isOnline: false,
      startAt: new Date("2026-12-22T14:00:00.000Z"),
      endAt: new Date("2026-12-22T16:30:00.000Z"),
      capacity: 50,
      status: EventStatus.UPCOMING,
      eligibility: "Open to all VCET students",
    },
  });

  // 2. Technologies & Sample Published Projects
  const techSeeds = [
    { name: "Next.js", slug: "nextjs" },
    { name: "TypeScript", slug: "typescript" },
    { name: "Prisma", slug: "prisma" },
    { name: "PostgreSQL", slug: "postgresql" },
    { name: "Python", slug: "python" },
  ];

  const techMap = new Map<string, string>();
  for (const t of techSeeds) {
    const record = await prisma.technology.upsert({
      where: { slug: t.slug },
      update: {},
      create: t,
      select: { id: true, slug: true },
    });
    techMap.set(record.slug, record.id);
  }

  const coreWebProject = await prisma.project.upsert({
    where: { slug: "core-web-platform" },
    update: {},
    create: {
      title: "CoRE-Web Unified Platform",
      slug: "core-web-platform",
      shortDescription:
        "Official student engineering community portal, event engine, and RBAC directory for CoRE VCET.",
      fullDescription:
        "Built with Next.js 14 App Router, TypeScript, Prisma ORM, and PostgreSQL to manage student registrations, project showcases, and community governance.",
      category: "Web Platform",
      status: ProjectStatus.DEPLOYED,
      approvalStatus: ApprovalStatus.PUBLISHED,
      featured: true,
      githubUrl: "https://github.com/core-vcet/Core-Web",
    },
    select: { id: true },
  });

  for (const techSlug of ["nextjs", "typescript", "prisma", "postgresql"]) {
    const technologyId = techMap.get(techSlug);
    if (technologyId) {
      await prisma.projectTechnology.upsert({
        where: {
          projectId_technologyId: {
            projectId: coreWebProject.id,
            technologyId,
          },
        },
        update: {},
        create: { projectId: coreWebProject.id, technologyId },
      });
    }
  }

  const ragProject = await prisma.project.upsert({
    where: { slug: "campus-rag-assistant" },
    update: {},
    create: {
      title: "VCET Campus Knowledge RAG",
      slug: "campus-rag-assistant",
      shortDescription:
        "Local document retrieval assistant for university academic calendars, syllabi, and lab manuals.",
      category: "Applied AI",
      status: ProjectStatus.IN_PROGRESS,
      approvalStatus: ApprovalStatus.PUBLISHED,
      featured: false,
      githubUrl: "https://github.com/core-vcet",
    },
    select: { id: true },
  });

  const pythonId = techMap.get("python");
  if (pythonId) {
    await prisma.projectTechnology.upsert({
      where: {
        projectId_technologyId: {
          projectId: ragProject.id,
          technologyId: pythonId,
        },
      },
      update: {},
      create: { projectId: ragProject.id, technologyId: pythonId },
    });
  }

  // 3. Sample Pinned Announcement
  await prisma.announcement.upsert({
    where: { slug: "open-source-sprint-kickoff" },
    update: {},
    create: {
      title: "Open Source Sprint: Good First Issues Live",
      slug: "open-source-sprint-kickoff",
      content:
        "1st and 2nd year VCET students can now claim starter issues on core-vcet/Core-Web and collaborate with CoRE domain leads.",
      priority: AnnouncementPriority.URGENT,
      published: true,
      publishedAt: new Date(),
    },
  });

  // 4. Sample Verified Achievement
  await prisma.achievement.upsert({
    where: { slug: "sih-2025-finalist" },
    update: {},
    create: {
      title: "Smart India Hackathon 2025 National Finalist",
      slug: "sih-2025-finalist",
      description:
        "CoRE VCET student engineering team selected as national finalists for real-time edge telemetry and smart agriculture automation.",
      issuer: "Ministry of Education Innovation Cell",
      date: new Date("2025-12-10T00:00:00.000Z"),
      verified: true,
    },
  });

  // 5. Sample Gallery Album
  await prisma.album.upsert({
    where: { slug: "hacksprint-2025-highlights" },
    update: {},
    create: {
      title: "HackSprint 2025 Highlights",
      slug: "hacksprint-2025-highlights",
      description:
        "24-hour student buildathon snapshots from the VCET Innovation Lab.",
    },
  });
}

async function main() {
  await seedRoles();
  await seedDefaultSiteSettings();
  await seedBootstrapSuperAdmin();
  await seedTechnologiesAndProjects();
  await seedLaunchSampleContent();
}

if (process.env.NODE_ENV !== "test") {
  main()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
