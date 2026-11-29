import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sanitizeForAudit } from "@/services/audit.service";
import {
  SiteSettingsData,
  SiteSettingsUpdateInput,
} from "@/types/settings.schema";

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  contactEmail: "core@vcetputtur.ac.in",
  githubUrl: "https://github.com/core-vcet",
  linkedinUrl: "",
  instagramUrl: "",
  joinOpen: true,
  leadershipName: "CoRE Student Lead",
  leadershipRole: "President, CoRE VCET",
  leadershipMessage:
    "Centre of Research Excellence (CoRE) at VCET Puttur is an active student engineering community building real-world software, AI, and hardware systems.",
};

const SETTINGS_KEYS = Object.keys(
  DEFAULT_SITE_SETTINGS
) as (keyof SiteSettingsData)[];

function mapRecordsToSiteSettings(
  records: { key: string; value: string }[]
): SiteSettingsData {
  const map = new Map(records.map((r) => [r.key, r.value]));

  const joinOpenRaw = map.get("joinOpen");
  const joinOpen =
    joinOpenRaw === "true"
      ? true
      : joinOpenRaw === "false"
        ? false
        : DEFAULT_SITE_SETTINGS.joinOpen;

  return {
    contactEmail:
      map.get("contactEmail") ?? DEFAULT_SITE_SETTINGS.contactEmail,
    githubUrl: map.get("githubUrl") ?? DEFAULT_SITE_SETTINGS.githubUrl,
    linkedinUrl: map.get("linkedinUrl") ?? DEFAULT_SITE_SETTINGS.linkedinUrl,
    instagramUrl:
      map.get("instagramUrl") ?? DEFAULT_SITE_SETTINGS.instagramUrl,
    joinOpen,
    leadershipName:
      map.get("leadershipName") ?? DEFAULT_SITE_SETTINGS.leadershipName,
    leadershipRole:
      map.get("leadershipRole") ?? DEFAULT_SITE_SETTINGS.leadershipRole,
    leadershipMessage:
      map.get("leadershipMessage") ?? DEFAULT_SITE_SETTINGS.leadershipMessage,
  };
}

/**
 * Fetches all public site settings and maps them to a typed SiteSettingsData object
 * with safe fallback defaults for any missing keys.
 */
export async function getPublicSiteSettings(): Promise<SiteSettingsData> {
  const records = await prisma.siteSetting.findMany({
    where: {
      isPublic: true,
      key: { in: SETTINGS_KEYS },
    },
    select: {
      key: true,
      value: true,
    },
  });

  return mapRecordsToSiteSettings(records);
}

/**
 * Updates one or more public site settings inside an atomic transaction
 * and records an immutable AuditLog entry.
 */
export async function updateSiteSettings(
  input: SiteSettingsUpdateInput,
  actorId: string,
  meta?: { ip?: string; userAgent?: string }
): Promise<SiteSettingsData> {
  const entries = Object.entries(input).filter(
    ([, val]) => val !== undefined
  ) as [keyof SiteSettingsData, string | boolean][];

  return prisma.$transaction(async (tx) => {
    const existingRecords = await tx.siteSetting.findMany({
      where: { key: { in: SETTINGS_KEYS } },
      select: { key: true, value: true },
    });

    const beforeSettings = mapRecordsToSiteSettings(existingRecords);

    for (const [key, value] of entries) {
      await tx.siteSetting.upsert({
        where: { key },
        update: {
          value: String(value),
          isPublic: true,
        },
        create: {
          key,
          value: String(value),
          isPublic: true,
        },
      });
    }

    const updatedRecords = await tx.siteSetting.findMany({
      where: { isPublic: true, key: { in: SETTINGS_KEYS } },
      select: { key: true, value: true },
    });

    const afterSettings = mapRecordsToSiteSettings(updatedRecords);

    if (entries.length > 0) {
      await tx.auditLog.create({
        data: {
          actorId,
          action: "SITE_SETTINGS_UPDATED",
          entity: "SiteSetting",
          entityId: "site_settings",
          before: sanitizeForAudit(beforeSettings) as Prisma.InputJsonValue,
          after: sanitizeForAudit(afterSettings) as Prisma.InputJsonValue,
          ip: meta?.ip ?? undefined,
          userAgent: meta?.userAgent ?? undefined,
        },
      });
    }

    return afterSettings;
  });
}
