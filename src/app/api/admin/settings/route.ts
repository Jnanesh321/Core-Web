import { NextRequest, NextResponse } from "next/server";
import { RoleName } from "@prisma/client";
import {
  requireAuth,
  AuthError,
  ForbiddenError,
} from "@/lib/auth";
import { hasAnyRole } from "@/lib/permissions";
import { siteSettingsUpdateSchema } from "@/types/settings.schema";
import { updateSiteSettings } from "@/services/settings.service";

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (!hasAnyRole(user.roles, [RoleName.ADMIN, RoleName.SUPER_ADMIN])) {
      throw new ForbiddenError(
        "Forbidden: Requires ADMIN or SUPER_ADMIN permissions"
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

    const validation = siteSettingsUpdateSchema.safeParse(body);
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

    const data = await updateSiteSettings(validation.data, user.id, {
      ip,
      userAgent,
    });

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

    console.error("[AdminSettingsRoute] Error updating site settings:", err);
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
