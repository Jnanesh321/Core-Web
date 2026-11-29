import { NextResponse } from "next/server";
import { getPublicSiteSettings } from "@/services/settings.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicSiteSettings();
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (err) {
    console.error("[SettingsRoute] Error fetching public site settings:", err);
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to load site settings",
        },
      },
      { status: 500 }
    );
  }
}
