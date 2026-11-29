import { NextRequest, NextResponse } from "next/server";
import { publicEventsQuerySchema } from "@/types/event.schema";
import { listPublicEvents } from "@/services/event.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const validation = publicEventsQuerySchema.safeParse({
      timeframe: searchParams.get("timeframe") || undefined,
      status: searchParams.get("status") || undefined,
      seriesSlug: searchParams.get("seriesSlug") || undefined,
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

    const data = await listPublicEvents(validation.data);
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (err) {
    console.error("[EventsRoute] Error listing events:", err);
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
