import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { membershipApplicationSchema } from "@/types/membership.schema";
import {
  AlreadyMemberError,
  DuplicatePendingApplicationError,
  submitMembershipApplication,
} from "@/services/membership.service";
import { Prisma } from "@prisma/client";

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();

    const body = await req.json().catch(() => null);
    const parsed = membershipApplicationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const application = await submitMembershipApplication(user.id, parsed.data);

    return NextResponse.json(
      {
        ok: true,
        data: application,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (
      err instanceof AlreadyMemberError ||
      err instanceof DuplicatePendingApplicationError
    ) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return NextResponse.json(
        { error: "USN or application conflict with existing record" },
        { status: 409 }
      );
    }

    console.error("[MembershipApplyRoute] Error submitting application:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
