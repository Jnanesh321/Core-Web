import { NextRequest, NextResponse } from "next/server";
import { RoleName } from "@prisma/client";
import { AuthError, ForbiddenError, requireAuth } from "@/lib/auth";
import { hasAnyRole } from "@/lib/permissions";
import { mediaUploadMetadataSchema } from "@/types/media.schema";
import {
  MediaUploadError,
  uploadValidatedImage,
} from "@/services/media.service";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (
      !hasAnyRole(user.roles, [
        RoleName.ADMIN,
        RoleName.SUPER_ADMIN,
        RoleName.CONTENT_CONTRIBUTOR,
        RoleName.EVENT_ORGANIZER,
      ])
    ) {
      throw new ForbiddenError(
        "Forbidden: Requires ADMIN, SUPER_ADMIN, CONTENT_CONTRIBUTOR, or EVENT_ORGANIZER permissions"
      );
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "INVALID_FORM_DATA",
            message: "Expected multipart/form-data request body",
          },
        },
        { status: 400 }
      );
    }

    const rawFile = formData.get("file");
    const file = rawFile instanceof File ? rawFile : null;

    const altTextRaw = formData.get("altText");
    const folderRaw = formData.get("folder");
    const albumIdRaw = formData.get("albumId");

    const metadataValidation = mediaUploadMetadataSchema.safeParse({
      altText: typeof altTextRaw === "string" && altTextRaw.trim() !== "" ? altTextRaw : undefined,
      folder: typeof folderRaw === "string" && folderRaw.trim() !== "" ? folderRaw : undefined,
      albumId: typeof albumIdRaw === "string" && albumIdRaw.trim() !== "" ? albumIdRaw : undefined,
    });

    if (!metadataValidation.success) {
      const flattened = metadataValidation.error.flatten();
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid upload metadata",
            details: flattened.fieldErrors,
          },
        },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for") || undefined;
    const userAgent = req.headers.get("user-agent") || undefined;

    const data = await uploadValidatedImage(
      file,
      metadataValidation.data,
      user,
      { ip, userAgent }
    );

    return NextResponse.json({ ok: true, data }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "UNAUTHORIZED",
            message: err.message,
          },
        },
        { status: 401 }
      );
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "FORBIDDEN",
            message: err.message,
          },
        },
        { status: 403 }
      );
    }
    if (err instanceof MediaUploadError) {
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

    console.error("[AdminMediaUploadRoute] Error uploading image:", err);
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
