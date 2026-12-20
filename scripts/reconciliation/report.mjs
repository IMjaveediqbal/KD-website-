import { PrismaClient } from "@prisma/client";
import { buildReconciliationReport } from "./report-core.mjs";

const prisma = new PrismaClient();

try {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      username: true,
      canonicalAccountId: true,
      identityLinks: { select: { provider: true } },
      profile: { select: { id: true } },
      _count: {
        select: {
          contributions: true,
          validationRecords: true,
          sessions: true,
        },
      },
    },
    orderBy: { id: "asc" },
  });

  const report = buildReconciliationReport(users);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} catch (error) {
  process.stderr.write("Reconciliation report failed. No changes were made.\n");
  process.stderr.write(`${error instanceof Error ? error.message : "Unknown database error"}\n`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
