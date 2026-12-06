
import { MembershipStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const publicMembersQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  skill: z.string().trim().max(50).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

export type PublicMembersQueryInput = z.infer<
  typeof publicMembersQuerySchema
>;

/**
 * Lists ACTIVE CoRE members with strictly public fields
 * (never email, phone, USN, or passwordHash).
 */
export async function listPublicMembers(query: PublicMembersQueryInput) {
  const { search, skill, page, limit } = query;

  const where: Prisma.MemberWhereInput = {
    membershipStatus: MembershipStatus.ACTIVE,
  };

  if (search) {
    where.OR = [
      { displayName: { contains: search, mode: "insensitive" } },
      { username: { contains: search, mode: "insensitive" } },
      { department: { contains: search, mode: "insensitive" } },
      { bio: { contains: search, mode: "insensitive" } },
    ];
  }

  if (skill) {
    where.skills = {
      some: {
        skill: {
          name: { equals: skill, mode: "insensitive" },
        },
      },
    };
  }

  const [members, total] = await prisma.$transaction([
    prisma.member.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ joinedAt: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        department: true,
        batchYear: true,
        joinedAt: true,
        skills: {
          select: {
            proficiency: true,
            skill: {
              select: {
                id: true,
                name: true,
                category: true,
              },
            },
          },
        },
        links: {
          select: {
            id: true,
            title: true,
            url: true,
            icon: true,
          },
        },
        user: {
          select: {
            studentProfile: {
              select: {
                department: true,
                year: true,
              },
            },
          },
        },
        _count: {
          select: {
            projects: true,
          },
        },
      },
    }),
    prisma.member.count({ where }),
  ]);

  const items = members.map((m) => ({
    id: m.id,
    username: m.username,
    displayName: m.displayName,
    bio: m.bio,
    avatarUrl: m.avatarUrl,
    department: m.department,
    batchYear: m.batchYear,
    joinedAt: m.joinedAt,
    skills: m.skills.map((s) => ({
      id: s.skill.id,
      name: s.skill.name,
      category: s.skill.category,
      proficiency: s.proficiency,
    })),
    links: m.links,
    studentProfile: m.user.studentProfile,
    projectsCount: m._count.projects,
  }));

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
