import { NextResponse } from "next/server";
import { hasTrustedRequestOrigin } from "@/lib/request-security";
import { destroySession } from "@/lib/auth";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  if (!hasTrustedRequestOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  const admin = await getCurrentAdmin();
  await destroySession();
  if (admin) {
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "ADMIN_LOGOUT",
        targetType: "USER_SESSION",
      },
    });
  }
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store, private" } });
}
