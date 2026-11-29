import { NextRequest, NextResponse } from "next/server";
import { RoleName } from "@prisma/client";
import { AuthError, ForbiddenError, requireAuth } from "@/lib/auth";
import { hasAnyRole } from "@/lib/permissions";
import { createEventSchema } from "@/types/event.schema";
import { createEvent, EventServiceError } from "@/services/event.service";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (
      !hasAnyRole(user.roles, [
        RoleName.ADMIN,
        RoleName.SUPER_ADMIN,
        RoleName.EVENT_ORGANIZER,
      ])
    ) {
      throw new ForbiddenError(
        "Forbidden: Requires ADMIN, SUPER_ADMIN, or EVENT_ORGANIZER permissions"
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

    const validation = createEventSchema.safeParse(body);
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

    const data = await createEvent(validation.data, user, { ip, userAgent });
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

    console.error("[AdminEventsRoute] Error creating event:", err);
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
