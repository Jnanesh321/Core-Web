import { NextRequest, NextResponse } from "next/server";
import { RoleName } from "@prisma/client";
import { AuthError, ForbiddenError, requireAuth } from "@/lib/auth";
import { hasAnyRole } from "@/lib/permissions";
import { updateMemberRolesSchema } from "@/types/admin-member.schema";
import {
  InvalidRoleError,
  LastSuperAdminError,
  MemberNotFoundError,
  updateMemberRoles,
} from "@/services/admin-member.service";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth();
    if (!hasAnyRole(user.roles, [RoleName.ADMIN, RoleName.SUPER_ADMIN])) {
      throw new ForbiddenError(
        "Forbidden: Requires ADMIN or SUPER_ADMIN permissions"
      );
    }

    const targetUserId = params?.id?.trim();
    if (!targetUserId) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Target user ID is required",
          },
        },
        { status: 400 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "INVALID_JSON",
            message: "Invalid JSON request body",
          },
        },
        { status: 400 }
      );
    }

    const validation = updateMemberRolesSchema.safeParse(body);
    if (!validation.success) {
      const flattened = validation.error.flatten();
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Validation failed",
            details: flattened.fieldErrors,
            formErrors: flattened.formErrors,
          },
        },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for") || undefined;
    const userAgent = req.headers.get("user-agent") || undefined;

    const data = await updateMemberRoles(
      targetUserId,
      validation.data.roles,
      user,
      { ip, userAgent }
    );

    return NextResponse.json({ ok: true, data }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "UNAUTHORIZED",
            message: err.message,
          },
        },
        { status: 401 }
      );
    }
    if (err instanceof ForbiddenError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "FORBIDDEN",
            message: err.message,
          },
        },
        { status: 403 }
      );
    }
    if (err instanceof MemberNotFoundError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "NOT_FOUND",
            message: err.message,
          },
        },
        { status: 404 }
      );
    }
    if (err instanceof InvalidRoleError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "INVALID_ROLE",
            message: err.message,
          },
        },
        { status: 400 }
      );
    }
    if (err instanceof LastSuperAdminError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "LAST_SUPER_ADMIN",
            message: err.message,
          },
        },
        { status: 400 }
      );
    }

    console.error("[AdminMemberRolesRoute] Error updating member roles:", err);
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
