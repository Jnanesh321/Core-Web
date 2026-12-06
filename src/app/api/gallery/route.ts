
import { NextRequest, NextResponse } from "next/server";
import { listPublicGallery } from "@/services/gallery.service";
import { galleryFilterSchema } from "@/types/gallery-filter.schema";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const validation = galleryFilterSchema.safeParse({
      eventSlug: searchParams.get("eventSlug") || undefined,
      category: searchParams.get("category") || undefined,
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

    const data = await listPublicGallery(validation.data);

    return NextResponse.json(
      { ok: true, data },
      { status: 200 }
    );
  } catch (err) {
    console.error("[GalleryRoute] Error listing albums:", err);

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
