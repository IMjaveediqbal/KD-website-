-- Additive identity mapping for an existing KD Website schema.
-- This migration deliberately does not merge users, rewrite foreign keys, or
-- migrate sessions. Apply only after confirming the existing "User" table and
-- PostgreSQL "Role" enum match the expected pre-migration schema.

ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'VISITOR';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'MODERATOR';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'DATA_STEWARD';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'AUDITOR';

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "canonicalAccountId" TEXT,
  ADD COLUMN IF NOT EXISTS "contributorLevel" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS "User_canonicalAccountId_key"
  ON "User" ("canonicalAccountId");

CREATE INDEX IF NOT EXISTS "User_contributorLevel_idx"
  ON "User" ("contributorLevel");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'User_contributorLevel_nonnegative_check'
      AND conrelid = '"User"'::regclass
  ) THEN
    ALTER TABLE "User"
      ADD CONSTRAINT "User_contributorLevel_nonnegative_check"
      CHECK ("contributorLevel" >= 0);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'User_canonicalAccountId_nonempty_check'
      AND conrelid = '"User"'::regclass
  ) THEN
    ALTER TABLE "User"
      ADD CONSTRAINT "User_canonicalAccountId_nonempty_check"
      CHECK ("canonicalAccountId" IS NULL OR length(btrim("canonicalAccountId")) > 0);
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "IdentityProviderLink" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "providerSubject" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "IdentityProviderLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "IdentityProviderLink_provider_providerSubject_key"
  ON "IdentityProviderLink" ("provider", "providerSubject");

CREATE INDEX IF NOT EXISTS "IdentityProviderLink_userId_idx"
  ON "IdentityProviderLink" ("userId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'IdentityProviderLink_userId_fkey'
      AND conrelid = '"IdentityProviderLink"'::regclass
  ) THEN
    ALTER TABLE "IdentityProviderLink"
      ADD CONSTRAINT "IdentityProviderLink_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;
