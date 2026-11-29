import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { registerForEventSchema } from "@/types/event.schema";
import {
  EventServiceError,
  registerStudentForEvent,
} from "@/services/event.service";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const user = await requireAuth();

    const slug = params?.slug?.trim();
    if (!slug) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Event slug is required",
          },
        },
        { status: 400 }
      );
    }

    let body: unknown = {};
    const rawText = await req.text();
    if (rawText.trim() !== "") {
      try {
        body = JSON.parse(rawText);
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
    }

    const validation = registerForEventSchema.safeParse(body);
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

    const data = await registerStudentForEvent(
      slug,
      user.id,
      validation.data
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

    console.error("[EventRegisterRoute] Error registering for event:", err);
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
