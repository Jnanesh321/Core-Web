import { NextRequest, NextResponse } from "next/server";
import { AuthError, ForbiddenError, requireAnyRole } from "@/lib/auth";
import { RoleName } from "@prisma/client";
import { updateAdminEventSchema } from "@/types/admin-event.schema";
import {
  AdminEventNotFoundError,
  DuplicateSlugError,
  updateAdminEvent,
} from "@/services/admin-event.service";

interface RouteParams {
  params: {
    id: string;
  };
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAnyRole(
      RoleName.ADMIN,
      RoleName.SUPER_ADMIN,
      RoleName.EVENT_ORGANIZER
    );

    const { id } = params;
    if (!id) {
      return NextResponse.json({ error: "Event ID is required" }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateAdminEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await updateAdminEvent(id, parsed.data);

    return NextResponse.json(
      {
        ok: true,
        data: updated,
      },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof AdminEventNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof DuplicateSlugError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }

    console.error("[AdminEventPatchRoute] Error updating event:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
