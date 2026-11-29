import { prisma } from "@/lib/prisma";
import { MembershipStatus, Prisma } from "@prisma/client";
import { PeopleQuery, PublicMemberDetail, PublicMemberSummary } from "@/types/people.schema";

export const PUBLIC_MEMBER_SELECT = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  department: true,
  batchYear: true,
  membershipStatus: true,
  showEmail: true,
  skills: {
    select: {
      skill: {
        select: {
          name: true,
        },
      },
    },
  },
  links: {
    select: {
      title: true,
      url: true,
      icon: true,
    },
  },
  projects: {
    where: {
      project: {
        approvalStatus: "PUBLISHED" as const,
      },
    },
    select: {
      role: true,
      isLead: true,
      project: {
        select: {
          id: true,
          title: true,
          slug: true,
        },
      },
    },
  },
  achievements: {
    where: {
      achievement: {
        verified: true,
      },
    },
    select: {
      achievement: {
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          date: true,
        },
      },
    },
  },
  user: {
    select: {
      email: true,
    },
  },
} as const;

export async function getPublicMembers(query: PeopleQuery): Promise<{
  items: PublicMemberSummary[];
  nextCursor: string | null;
}> {
  const { search, skill, year, status, cursor, limit } = query;

  const whereConditions: Prisma.MemberWhereInput[] = [
    {
      membershipStatus: status
        ? status
        : { in: [MembershipStatus.ACTIVE, MembershipStatus.ALUMNI] },
    },
  ];

  if (search) {
    whereConditions.push({
      OR: [
        { displayName: { contains: search, mode: "insensitive" } },
        { username: { contains: search, mode: "insensitive" } },
        {
          skills: {
            some: {
              skill: {
                name: { contains: search, mode: "insensitive" },
              },
            },
          },
        },
      ],
    });
  }

  if (skill) {
    whereConditions.push({
      skills: {
        some: {
          skill: {
            name: { equals: skill, mode: "insensitive" },
          },
        },
      },
    });
  }

  if (year !== undefined) {
    whereConditions.push({
      batchYear: year,
    });
  }

  const where: Prisma.MemberWhereInput = {
    AND: whereConditions,
  };

  const members = await prisma.member.findMany({
    where,
    take: limit + 1,
    cursor: cursor ? { id: cursor } : undefined,
    skip: cursor ? 1 : 0,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      department: true,
      batchYear: true,
      skills: {
        select: {
          skill: {
            select: {
              name: true,
            },
          },
        },
      },
      _count: {
        select: {
          projects: {
            where: {
              project: {
                approvalStatus: "PUBLISHED",
              },
            },
          },
        },
      },
    },
  });

  let nextCursor: string | null = null;
  if (members.length > limit) {
    const nextItem = members.pop();
    nextCursor = nextItem?.id ?? null;
  }

  const items: PublicMemberSummary[] = members.map((m) => ({
    id: m.id,
    username: m.username,
    name: m.displayName,
    photoUrl: m.avatarUrl,
    title: m.department,
    batch: m.batchYear,
    skills: m.skills.map((s) => s.skill.name),
    projectCount: m._count.projects,
  }));

  return { items, nextCursor };
}

export async function getPublicMemberByUsername(
  username: string
): Promise<PublicMemberDetail | null> {
  const member = await prisma.member.findFirst({
    where: {
      username: {
        equals: username,
        mode: "insensitive",
      },
      membershipStatus: { in: [MembershipStatus.ACTIVE, MembershipStatus.ALUMNI] },
    },
    select: PUBLIC_MEMBER_SELECT,
  });

  if (!member) {
    return null;
  }

  return {
    id: member.id,
    username: member.username,
    name: member.displayName,
    photoUrl: member.avatarUrl,
    title: member.department,
    batch: member.batchYear,
    bio: member.bio,
    department: member.department,
    status: member.membershipStatus,
    email: member.showEmail ? member.user.email : null,
    skills: member.skills.map((s) => s.skill.name),
    projectCount: member.projects.length,
    links: member.links.map((l) => ({
      title: l.title,
      url: l.url,
      icon: l.icon,
    })),
    projects: member.projects.map((p) => ({
      id: p.project.id,
      title: p.project.title,
      slug: p.project.slug,
      role: p.role,
      isLead: p.isLead,
    })),
    achievements: member.achievements.map((a) => ({
      id: a.achievement.id,
      title: a.achievement.title,
      slug: a.achievement.slug,
      description: a.achievement.description,
      date: a.achievement.date,
    })),
    events: [],
  };
}
