
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AchievementFilter } from "@/types/achievement-filter.schema";

// Fields required for the public achievement API
const achievementPublicSelect = {
  id: true,
  title: true,
  description: true,
  type: true,
  level: true,
  date: true,
  issuer: true,
  proofUrl: true,
  proofPublic: true,

  members: {
    select: {
      member: {
        select: {
          username: true,
          displayName: true,
        },
      },
    },
  },

  event: {
    select: {
      slug: true,
      title: true,
    },
  },

  project: {
    select: {
      slug: true,
      title: true,
    },
  },
} satisfies Prisma.AchievementSelect;

type AchievementWithRelations = Prisma.AchievementGetPayload<{
  select: typeof achievementPublicSelect;
}>;

// Format database records into the API response structure
function formatAchievement(achievement: AchievementWithRelations) {
  return {
    id: achievement.id,
    title: achievement.title,
    description: achievement.description,
    type: achievement.type,
    level: achievement.level,
    date: achievement.date,
    organizer: achievement.issuer,

    ...(achievement.proofPublic && achievement.proofUrl
      ? { proofUrl: achievement.proofUrl }
      : {}),

    members: achievement.members.map(({ member }) => ({
      username: member.username,
      name: member.displayName,
    })),

    ...(achievement.event
      ? {
          event: {
            slug: achievement.event.slug,
            title: achievement.event.title,
          },
        }
      : {}),

    ...(achievement.project
      ? {
          project: {
            slug: achievement.project.slug,
            title: achievement.project.title,
          },
        }
      : {}),
  };
}

/**
 * Lists verified and public achievements with optional filters
 * and cursor-based pagination.
 */
export async function listPublicAchievements(query: AchievementFilter) {
  const { type, level, year, cursor, limit } = query;

  const where: Prisma.AchievementWhereInput = {
    verified: true,
    public: true,
  };

  // Filter by achievement type
  if (type) {
    where.type = {
      equals: type,
      mode: "insensitive",
    };
  }

  // Filter by achievement level
  if (level) {
    where.level = {
      equals: level,
      mode: "insensitive",
    };
  }

  // Filter by year
  if (year !== undefined) {
    where.date = {
      gte: new Date(Date.UTC(year, 0, 1)),
      lt: new Date(Date.UTC(year + 1, 0, 1)),
    };
  }

  const achievements = await prisma.achievement.findMany({
    where,
    take: limit + 1,

    ...(cursor
      ? {
          cursor: { id: cursor },
          skip: 1,
        }
      : {}),

    orderBy: [
      { date: "desc" },
      { createdAt: "desc" },
      { id: "desc" },
    ],

    select: achievementPublicSelect,
  });

  // Check whether another page exists
  const hasMore = achievements.length > limit;

  const items = achievements
    .slice(0, limit)
    .map(formatAchievement);

  return {
    items,
    pagination: {
      limit,
      hasMore,
      nextCursor: hasMore ? items[items.length - 1].id : null,
    },
  };
}
