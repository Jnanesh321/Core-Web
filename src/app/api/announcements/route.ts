import { NextRequest, NextResponse } from "next/server";
import { publicAnnouncementsQuerySchema } from "@/types/announcement.schema";
import { listPublicAnnouncements } from "@/services/announcement.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const validation = publicAnnouncementsQuerySchema.safeParse({
      pinned: searchParams.get("pinned") || undefined,
      priority: searchParams.get("priority") || undefined,
      search: searchParams.get("search") || undefined,
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!validation.success) {
      const flattened = validation.error.flatten();
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid query parameters",
            details: flattened.fieldErrors,
          },
        },
        { status: 400 }
      );
    }

    const data = await listPublicAnnouncements(validation.data);
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (err) {
    console.error("[AnnouncementsRoute] Error listing announcements:", err);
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
