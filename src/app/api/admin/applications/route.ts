import { NextRequest, NextResponse } from "next/server";
import { AuthError, ForbiddenError, requireRole } from "@/lib/auth";
import { RoleName } from "@prisma/client";
import { adminApplicationsQuerySchema } from "@/types/membership.schema";
import { getAdminApplications } from "@/services/membership.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireRole(RoleName.ADMIN);

    const { searchParams } = new URL(req.url);
    const parsed = adminApplicationsQuerySchema.safeParse({
      status: searchParams.get("status") || undefined,
      cursor: searchParams.get("cursor") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await getAdminApplications(parsed.data);

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }

    console.error("[AdminApplicationsRoute] Error fetching applications:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
