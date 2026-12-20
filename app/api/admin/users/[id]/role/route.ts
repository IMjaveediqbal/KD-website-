import { NextResponse } from "next/server";
import { hasTrustedRequestOrigin } from "@/lib/request-security";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { canAssignUserRole, isUserRole } from "@/lib/admin-policy";
import { checkAdminApiRateLimit } from "@/lib/admin-api-rate-limit";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!hasTrustedRequestOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  const actor = await getCurrentAdmin();
  if (!actor) return NextResponse.json({ error: "Administrator authentication required." }, { status: 401 });

  const rateLimitResponse = await checkAdminApiRateLimit(request, actor.id, "user-role");
  if (rateLimitResponse) return rateLimitResponse;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid role assignment." }, { status: 400 });
  }

  const input = body as { role?: unknown; reason?: unknown };
  const nextRole = input.role;
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  if (!isUserRole(nextRole) || reason.length < 5 || reason.length > 1000) {
    return NextResponse.json({ error: "A valid role and reason (5–1000 characters) are required." }, { status: 400 });
  }
  if (id === actor.id) {
    return NextResponse.json({ error: "You cannot change your own role." }, { status: 403 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({
        where: { id },
        select: { id: true, role: true },
      });
      if (!target) return { kind: "missing" as const };
      if (!canAssignUserRole(actor.role, target.role, nextRole)) {
        return { kind: "forbidden" as const };
      }
      if (target.role === nextRole) return { kind: "unchanged" as const };

      await tx.user.update({ where: { id }, data: { role: nextRole } });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "USER_ROLE_CHANGED",
          targetType: "User",
          targetId: id,
          metadata: {
            previousRole: target.role,
            newRole: nextRole,
            reason,
          },
        },
      });
      return { kind: "updated" as const, previousRole: target.role };
    });

    if (result.kind === "missing") return NextResponse.json({ error: "User account not found." }, { status: 404 });
    if (result.kind === "forbidden") return NextResponse.json({ error: "Your role cannot make this change." }, { status: 403 });
    if (result.kind === "unchanged") return NextResponse.json({ success: true, role: nextRole, unchanged: true });
    return NextResponse.json({ success: true, role: nextRole, previousRole: result.previousRole });
  } catch {
    return NextResponse.json({ error: "Unable to update user role." }, { status: 500 });
  }
}
