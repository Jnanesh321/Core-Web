import { NextRequest, NextResponse } from "next/server";
import { AuthError, ForbiddenError, requireAnyRole } from "@/lib/auth";
import { RoleName } from "@prisma/client";
import { createAdminEventSchema } from "@/types/admin-event.schema";
import {
  createAdminEvent,
  DuplicateSlugError,
} from "@/services/admin-event.service";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAnyRole(
      RoleName.ADMIN,
      RoleName.SUPER_ADMIN,
      RoleName.EVENT_ORGANIZER
    );

    const body = await req.json().catch(() => null);
    const parsed = createAdminEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const event = await createAdminEvent(parsed.data, user.id);

    return NextResponse.json(
      {
        ok: true,
        data: event,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof DuplicateSlugError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }

    console.error("[AdminEventsRoute] Error creating event:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
