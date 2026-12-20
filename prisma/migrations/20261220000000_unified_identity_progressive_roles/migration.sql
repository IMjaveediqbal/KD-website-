ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'MODERATOR';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'DATA_STEWARD';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'AUDITOR';

ALTER TABLE "User"
  ADD COLUMN "contributorLevel" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "AdminAccount"
  ADD COLUMN "canonicalUserId" TEXT;

ALTER TABLE "AdminAccount"
  ALTER COLUMN "passwordHash" DROP NOT NULL;

-- Retire the old separate administrator credentials. Admin access now comes
-- from the canonical User account and its shared session.
UPDATE "AdminAccount" SET "passwordHash" = NULL;

CREATE UNIQUE INDEX "AdminAccount_canonicalUserId_key"
  ON "AdminAccount"("canonicalUserId");

ALTER TABLE "AdminAccount"
  ADD CONSTRAINT "AdminAccount_canonicalUserId_fkey"
  FOREIGN KEY ("canonicalUserId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
