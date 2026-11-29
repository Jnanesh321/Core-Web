import { NextRequest, NextResponse } from "next/server";
import { publicProjectsQuerySchema } from "@/types/project.schema";
import { listPublicProjects } from "@/services/project.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const validation = publicProjectsQuerySchema.safeParse({
      status: searchParams.get("status") || undefined,
      category: searchParams.get("category") || undefined,
      featured: searchParams.get("featured") || undefined,
      search: searchParams.get("search") || undefined,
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

    const data = await listPublicProjects(validation.data);
    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (err) {
    console.error("[ProjectsRoute] Error listing projects:", err);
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
