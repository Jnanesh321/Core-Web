
import { NextRequest, NextResponse } from "next/server";
import { listPublicAchievements } from "@/services/achievement.service";
import { achievementFilterSchema } from "@/types/achievement-filter.schema";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const validation = achievementFilterSchema.safeParse({
      type: searchParams.get("type") || undefined,
      level: searchParams.get("level") || undefined,
      year: searchParams.get("year") || undefined,
      cursor: searchParams.get("cursor") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!validation.success) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid query parameters",
            details: validation.error.flatten().fieldErrors,
          },
        },
        { status: 400 }
      );
    }

    const data = await listPublicAchievements(validation.data);

    return NextResponse.json(
      { ok: true, data },
      { status: 200 }
    );
  } catch (err) {
    console.error("[AchievementsRoute] Error listing achievements:", err);

    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      },
      { status: 500 }
    );
  }
}
