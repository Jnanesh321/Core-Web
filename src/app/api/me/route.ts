import { NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { getMyProfile } from "@/services/me.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireAuth();

    const profile = await getMyProfile(user.id);
    if (!profile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    return NextResponse.json(profile, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }

    console.error("[MeRoute] Error fetching current user profile:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
