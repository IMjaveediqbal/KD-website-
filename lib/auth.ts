import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { isUserSessionUsable } from "@/lib/access-policy";

const SESSION_COOKIE = "kd_session";
const SESSION_DAYS = 30;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({ data: { tokenHash, userId, expiresAt } });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          role: true,
          contributorLevel: true,
          status: true,
          emailVerifiedAt: true,
          createdAt: true,
          updatedAt: true,
          profile: true,
        },
      },
    },
  });

  if (!session || !isUserSessionUsable(session)) {
    if (session) await prisma.session.delete({ where: { id: session.id } });
    store.delete(SESSION_COOKIE);
    return null;
  }

  if (session.user.status !== "ACTIVE") {
    await prisma.session.delete({ where: { id: session.id } });
    store.delete(SESSION_COOKIE);
    return null;
  }
  return session.user;
}
