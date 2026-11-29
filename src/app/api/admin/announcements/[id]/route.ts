import { NextRequest, NextResponse } from "next/server";
import { RoleName } from "@prisma/client";
import { AuthError, ForbiddenError, requireAuth } from "@/lib/auth";
import { hasAnyRole } from "@/lib/permissions";
import { updateAnnouncementSchema } from "@/types/announcement.schema";
import {
  AnnouncementServiceError,
  updateAnnouncement,
} from "@/services/announcement.service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (
      !hasAnyRole(user.roles, [
        RoleName.ADMIN,
        RoleName.SUPER_ADMIN,
        RoleName.CONTENT_CONTRIBUTOR,
      ])
    ) {
      throw new ForbiddenError(
        "Forbidden: Requires ADMIN, SUPER_ADMIN, or CONTENT_CONTRIBUTOR permissions"
      );
    }

    const announcementId = params?.id?.trim();
    if (!announcementId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Announcement ID is required",
          },
        },
        { status: 400 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "INVALID_JSON",
            message: "Invalid JSON request body",
          },
        },
        { status: 400 }
      );
    }

    const validation = updateAnnouncementSchema.safeParse(body);
    if (!validation.success) {
      const flattened = validation.error.flatten();
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Validation failed",
            details: flattened.fieldErrors,
            formErrors: flattened.formErrors,
          },
        },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for") || undefined;
    const userAgent = req.headers.get("user-agent") || undefined;

    const data = await updateAnnouncement(
      announcementId,
      validation.data,
      user,
      { ip, userAgent }
    );
    return NextResponse.json({ ok: true, data }, { status: 200 });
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
    if (err instanceof AnnouncementServiceError) {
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

    console.error(
      "[AdminAnnouncementUpdateRoute] Error updating announcement:",
      err
    );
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
