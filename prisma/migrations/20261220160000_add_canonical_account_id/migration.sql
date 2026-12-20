-- Additive mapping only. Existing Website user IDs, sessions, profiles,
-- contribution ownership, validation history, and consent records are untouched.
ALTER TABLE "User"
ADD COLUMN IF NOT EXISTS "canonicalAccountId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "User_canonicalAccountId_key"
ON "User"("canonicalAccountId");
