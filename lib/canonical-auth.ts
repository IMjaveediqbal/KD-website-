import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const COOKIE = "kd_canonical_session";
const CANONICAL_ROLES = new Set(["CONTRIBUTOR", "VALIDATOR", "RESEARCHER", "EXPERT", "ADMIN", "SUPER_ADMIN"]);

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

    const identity = (await response.json()) as {
      id: string;
      role: string;
      contributor_level: number;
    };
    if (!CANONICAL_ROLES.has(identity.role) ||
        !Number.isSafeInteger(identity.contributor_level) ||
        identity.contributor_level < 0) return null;

    const user = await prisma.user.findUnique({
      where: { canonicalAccountId: identity.id },
      include: { profile: true },
    });
    if (!user || user.status !== "ACTIVE") return null;

    if (user.role !== identity.role || user.contributorLevel !== identity.contributor_level) {
      return prisma.user.update({
        where: { id: user.id },
        data: {
          role: identity.role as Role,
          contributorLevel: identity.contributor_level,
        },
        include: { profile: true },
      });
    }
    return user;
  } catch {
    return null;
  }
}
