import { NextRequest, NextResponse } from "next/server";
import {
  EventServiceError,
  getPublicEventBySlug,
} from "@/services/event.service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const slug = params?.slug?.trim();
    if (!slug) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Event slug is required",
          },
        },
        { status: 400 }
      );
    }

    const data = await getPublicEventBySlug(slug);
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (err) {
    if (err instanceof EventServiceError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: err.code,
            message: err.message,
          },
        },
        { status: err.statusCode }
      );
    }

    console.error("[EventDetailRoute] Error fetching event:", err);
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
