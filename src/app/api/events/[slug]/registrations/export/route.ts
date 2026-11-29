import { NextRequest, NextResponse } from "next/server";
import { AuthError, ForbiddenError, requireEventOrganizer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RegistrationStatus } from "@prisma/client";
import { exportEventRegistrationsCsv } from "@/services/event-registration.service";
import { logAudit } from "@/services/audit.service";
import { AuditActions } from "@/types/audit";
import { z } from "zod";

interface RouteParams {
  params: {
    slug: string;
  };
}

const exportQuerySchema = z.object({
  status: z.nativeEnum(RegistrationStatus).optional(),
});

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { slug } = params;
    if (!slug) {
      return NextResponse.json({ error: "Event slug is required" }, { status: 400 });
    }

    // 1. Look up event
    const event = await prisma.event.findUnique({
      where: { slug },
      select: { id: true, slug: true, title: true },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    // 2. Authorize organizer or ADMIN+
    const user = await requireEventOrganizer(event.id);

    // 3. Validate query parameter
    const { searchParams } = new URL(req.url);
    const parsedQuery = exportQuerySchema.safeParse({
      status: searchParams.get("status") || undefined,
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: parsedQuery.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const statusFilter = parsedQuery.data.status;

    // 4. Generate CSV
    const { csv, rowCount } = await exportEventRegistrationsCsv(
      event.id,
      statusFilter
    );

    // 5. Audit Log (Never includes personal data, only rowCount & metadata)
    await logAudit({
      action: AuditActions.REGISTRATIONS_EXPORTED,
      entity: "Event",
      entityId: event.id,
      actorId: user.id,
      after: {
        rowCount,
        statusFilter: statusFilter || "ALL",
      },
    });

    // 6. Return attachment response
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="registrations-${event.slug}.csv"`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }

    console.error("[ExportRegistrationsRoute] Error generating CSV:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
