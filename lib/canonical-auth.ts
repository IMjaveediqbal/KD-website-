import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE = "kd_canonical_session";

export async function getCanonicalWebsiteUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  const apiUrl = process.env.KDA_CANONICAL_API_URL?.replace(/\/$/, "");
  if (!token) return undefined;
  if (!apiUrl) return null;

  try {
    const response = await fetch(`${apiUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const identity = (await response.json()) as { id: string };
    return prisma.user.findUnique({
      where: { canonicalAccountId: identity.id },
      include: { profile: true },
    });
  } catch {
    return null;
  }
}
