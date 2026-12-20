import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const confirmation = process.env.CONFIRM_SUPER_ADMIN_BOOTSTRAP;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set SUPER_ADMIN_EMAIL to the email of an existing contributor account.");
  }
  if (confirmation !== "YES") {
    throw new Error("Set CONFIRM_SUPER_ADMIN_BOOTSTRAP=YES to confirm this one-time privileged operation.");
  }

  const result = await prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true, status: true },
    });
    if (!target) {
      throw new Error("The account does not exist. Register through the public contributor flow first.");
    }
    if (target.status !== "ACTIVE") {
      throw new Error("Only an active account can be bootstrapped as Super Admin.");
    }
    if (target.role === "SUPER_ADMIN") {
      throw new Error("This account is already SUPER_ADMIN.");
    }
    const existingRoot = await tx.user.findFirst({
      where: { role: "SUPER_ADMIN" },
      select: { id: true },
    });
    if (existingRoot) {
      throw new Error("A SUPER_ADMIN already exists. Additional root accounts require a separately reviewed procedure.");
    }

    const updated = await tx.user.update({
      where: { id: target.id },
      data: { role: "SUPER_ADMIN" },
      select: { id: true, email: true, role: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: null,
        action: "SUPER_ADMIN_BOOTSTRAPPED",
        targetType: "User",
        targetId: target.id,
        metadata: {
          email: target.email,
          previousRole: target.role,
          newRole: "SUPER_ADMIN",
          method: "controlled_cli",
        },
      },
    });
    return updated;
  });

  console.log("Existing account promoted:", result.email, "role:", result.role);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Super Admin bootstrap failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
