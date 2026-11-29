import { NextRequest, NextResponse } from "next/server";
import { RoleName } from "@prisma/client";
import { AuthError, ForbiddenError, requireAuth } from "@/lib/auth";
import { hasAnyRole } from "@/lib/permissions";
import { reviewJoinApplicationSchema } from "@/types/join-application.schema";
import {
  JoinApplicationError,
  reviewJoinApplication,
} from "@/services/join-application.service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (!hasAnyRole(user.roles, [RoleName.ADMIN, RoleName.SUPER_ADMIN])) {
      throw new ForbiddenError(
        "Forbidden: Requires ADMIN or SUPER_ADMIN permissions"
      );
    }

    const applicationId = params?.id?.trim();
    if (!applicationId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Application ID is required",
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

    const validation = reviewJoinApplicationSchema.safeParse(body);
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

    const data = await reviewJoinApplication(
      applicationId,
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
    if (err instanceof JoinApplicationError) {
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

    console.error("[AdminApplicationReviewRoute] Error reviewing application:", err);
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
