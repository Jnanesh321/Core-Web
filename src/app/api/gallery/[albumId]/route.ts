
import { NextRequest, NextResponse } from "next/server";
import { getPublicGalleryAlbum } from "@/services/gallery.service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { albumId: string } }
) {
  try {
    const { albumId } = params;

    const album = await getPublicGalleryAlbum(albumId);

    if (!album) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "NOT_FOUND",
            message: "Gallery album not found",
          },
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { ok: true, data: album },
      { status: 200 }
    );
  } catch (err) {
    console.error("[GalleryAlbumRoute] Error fetching album:", err);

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
