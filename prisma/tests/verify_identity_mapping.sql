-- Run against a disposable clone after applying the identity mapping migration.
-- This is a read-only invariant check wrapped in a transaction.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'User'
      AND column_name = 'canonicalAccountId'
      AND is_nullable = 'YES'
  ) THEN
    RAISE EXCEPTION 'User.canonicalAccountId must exist and remain nullable';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'User'
      AND column_name = 'contributorLevel'
      AND column_default LIKE '%0%'
      AND is_nullable = 'NO'
  ) THEN
    RAISE EXCEPTION 'User.contributorLevel must be NOT NULL with default 0';
  END IF;

  IF EXISTS (SELECT 1 FROM "User" WHERE "contributorLevel" < 0) THEN
    RAISE EXCEPTION 'Negative contributor levels found';
  END IF;

  IF EXISTS (
    SELECT 1 FROM "User"
    WHERE "canonicalAccountId" IS NOT NULL
      AND length(btrim("canonicalAccountId")) = 0
  ) THEN
    RAISE EXCEPTION 'Blank canonical account mappings found';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = current_schema()
      AND indexname = 'User_canonicalAccountId_key'
  ) THEN
    RAISE EXCEPTION 'Unique canonical account index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = current_schema()
      AND indexname = 'IdentityProviderLink_provider_providerSubject_key'
  ) THEN
    RAISE EXCEPTION 'Unique provider subject index is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'IdentityProviderLink_userId_fkey'
      AND conrelid = '"IdentityProviderLink"'::regclass
  ) THEN
    RAISE EXCEPTION 'Identity provider link foreign key is missing';
  END IF;
END
$$;

ROLLBACK;
