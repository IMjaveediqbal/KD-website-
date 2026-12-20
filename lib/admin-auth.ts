import { getCurrentUser } from "@/lib/auth";

const ADMIN_ROLES = new Set(["ADMIN", "SUPER_ADMIN"]);

export async function getCurrentAdmin() {
  const user = await getCurrentUser();
  if (!user || !ADMIN_ROLES.has(user.role)) return null;
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
  };
}

export async function requireAdmin() {
  const user = await getCurrentAdmin();
  if (!user) throw new Error("ADMIN_UNAUTHENTICATED");
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireAdmin();
  if (user.role !== "SUPER_ADMIN") throw new Error("ADMIN_FORBIDDEN");
  return user;
}
