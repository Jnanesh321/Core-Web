import { prisma } from "@/lib/prisma";
import { RoleName } from "@prisma/client";
import { generatePassCode } from "@/services/event-registration.service";

export interface MyStudentProfile {
  department: string;
  batch: number;
  usn: string;
}

export interface MyMemberProfile {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  department: string;
  batchYear: number;
  membershipStatus: string;
  joinedAt: Date | null;
}

export interface MyProfileResponse {
  id: string;
  name: string | null;
  email: string | null;
  roles: RoleName[];
  memberProfile: MyMemberProfile | null;
  studentProfile: MyStudentProfile | null;
}

export interface MyRegistrationItem {
  id: string;
  passCode: string;
  status: string;
  registeredAt: Date;
  event: {
    id: string;
    slug: string;
    title: string;
    category: string | null;
    status: string;
    startAt: Date;
    endAt: Date;
    venue: string | null;
  };
  team: {
    id: string;
    name: string;
  } | null;
}

export async function getMyProfile(userId: string): Promise<MyProfileResponse | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      roles: {
        select: {
          role: {
            select: {
              name: true,
            },
          },
        },
      },
      studentProfile: {
        select: {
          usn: true,
          department: true,
          year: true,
        },
      },
      member: {
        select: {
          id: true,
          username: true,
          displayName: true,
          bio: true,
          avatarUrl: true,
          department: true,
          batchYear: true,
          membershipStatus: true,
          joinedAt: true,
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  const roles = user.roles.map((r) => r.role.name);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roles,
    studentProfile: user.studentProfile
      ? {
          department: user.studentProfile.department,
          batch: user.studentProfile.year,
          usn: user.studentProfile.usn,
        }
      : null,
    memberProfile: user.member
      ? {
          id: user.member.id,
          username: user.member.username,
          displayName: user.member.displayName,
          bio: user.member.bio,
          avatarUrl: user.member.avatarUrl,
          department: user.member.department,
          batchYear: user.member.batchYear,
          membershipStatus: user.member.membershipStatus,
          joinedAt: user.member.joinedAt,
        }
      : null,
  };
}

export async function getMyRegistrations(
  userId: string
): Promise<MyRegistrationItem[]> {
  const registrations = await prisma.eventRegistration.findMany({
    where: { userId },
    orderBy: {
      event: {
        startAt: "desc",
      },
    },
    select: {
      id: true,
      passCode: true,
      status: true,
      registeredAt: true,
      event: {
        select: {
          id: true,
          slug: true,
          title: true,
          tagLine: true,
          location: true,
          status: true,
          startAt: true,
          endAt: true,
          series: {
            select: {
              name: true,
            },
          },
        },
      },
      team: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return await Promise.all(
    registrations.map(async (r) => {
      let passCode = r.passCode;
      if (!passCode) {
        passCode = generatePassCode();
        await prisma.eventRegistration.update({
          where: { id: r.id },
          data: { passCode },
        });
      }

      return {
        id: r.id,
        passCode,
        status: r.status,
        registeredAt: r.registeredAt,
        event: {
          id: r.event.id,
          slug: r.event.slug,
          title: r.event.title,
          category: r.event.series?.name ?? r.event.tagLine ?? null,
          status: r.event.status,
          startAt: r.event.startAt,
          endAt: r.event.endAt,
          venue: r.event.location,
        },
        team: r.team
          ? {
              id: r.team.id,
              name: r.team.name,
            }
          : null,
      };
    })
  );
}
