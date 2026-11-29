import { NextRequest, NextResponse } from "next/server";
import { AuthError, ForbiddenError, requireRole } from "@/lib/auth";
import { RoleName } from "@prisma/client";
import { adminDecisionSchema } from "@/types/membership.schema";
import {
  ApplicationAlreadyProcessedError,
  ApplicationNotFoundError,
  reviewMembershipApplication,
} from "@/services/membership.service";

interface RouteParams {
  params: {
    id: string;
  };
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireRole(RoleName.ADMIN);
    const { id: applicationId } = params;

    if (!applicationId) {
      return NextResponse.json(
        { error: "Application ID is required" },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = adminDecisionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await reviewMembershipApplication(
      applicationId,
      admin.id,
      parsed.data
    );

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof ApplicationNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof ApplicationAlreadyProcessedError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }

    console.error("[AdminApplicationReviewRoute] Error reviewing application:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
