import { NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { getMyRegistrations } from "@/services/me.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireAuth();

    const registrations = await getMyRegistrations(user.id);

    return NextResponse.json(registrations, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }

    console.error("[MeRegistrationsRoute] Error fetching user registrations:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
