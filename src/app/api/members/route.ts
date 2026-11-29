import { NextRequest, NextResponse } from "next/server";
import {
  listPublicMembers,
  publicMembersQuerySchema,
} from "@/services/public-showcase.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const validation = publicMembersQuerySchema.safeParse({
      search: searchParams.get("search") || undefined,
      skill: searchParams.get("skill") || undefined,
      page: searchParams.get("page") || undefined,
      limit: searchParams.get("limit") || undefined,
    });

    if (!validation.success) {
      const flattened = validation.error.flatten();
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid query parameters",
            details: flattened.fieldErrors,
          },
        },
        { status: 400 }
      );
    }

    const data = await listPublicMembers(validation.data);
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (err) {
    console.error("[MembersRoute] Error listing members:", err);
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
