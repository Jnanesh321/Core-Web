import { NextRequest, NextResponse } from "next/server";
import { peopleQuerySchema } from "@/types/people.schema";
import { getPublicMembers } from "@/services/member.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = peopleQuerySchema.safeParse({
      search: searchParams.get("search") || undefined,
      skill: searchParams.get("skill") || undefined,
      year: searchParams.get("year") || undefined,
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

    const result = await getPublicMembers(parsed.data);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "s-maxage=60, stale-while-revalidate",
      },
    });
  } catch (err) {
    console.error("[PeopleRoute] Error fetching members:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
