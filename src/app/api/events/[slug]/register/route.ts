import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { registerEventSchema } from "@/types/event-registration.schema";
import {
  cancelRegistration,
  CancellationUnavailableError,
  DuplicateRegistrationError,
  EventCapacityReachedError,
  EventNotFoundError,
  IneligibleForEventError,
  registerForEvent,
  RegistrationClosedError,
  RegistrationNotFoundError,
  TeamMemberNotFoundError,
} from "@/services/event-registration.service";
import { Prisma } from "@prisma/client";

interface RouteParams {
  params: {
    slug: string;
  };
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    const { slug } = params;

    if (!slug) {
      return NextResponse.json({ error: "Event slug is required" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = registerEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const registration = await registerForEvent(slug, user, parsed.data);

    return NextResponse.json(
      {
        ok: true,
        data: registration,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof EventNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof IneligibleForEventError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof RegistrationClosedError) {
      return NextResponse.json({ error: "REGISTRATION_CLOSED" }, { status: 409 });
    }
    if (err instanceof EventCapacityReachedError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    if (err instanceof DuplicateRegistrationError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "ALREADY_REGISTERED",
            message: err.message,
            ...(err.details ? { details: err.details } : {}),
          },
        },
        { status: 409 }
      );
    }
    if (err instanceof TeamMemberNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "User is already registered for this event" },
        { status: 409 }
      );
    }

    console.error("[EventRegistrationRoute] Registration error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    const { slug } = params;

    if (!slug) {
      return NextResponse.json({ error: "Event slug is required" }, { status: 400 });
    }

    const result = await cancelRegistration(slug, user.id);

    return NextResponse.json(
      {
        ok: true,
        message: result.message,
      },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof EventNotFoundError || err instanceof RegistrationNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof CancellationUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }

    console.error("[EventRegistrationRoute] Cancellation error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
