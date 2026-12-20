# Website canonical account mapping

## Schema change

The Website `User` model now has a nullable, unique `canonicalAccountId` field. It stores the ID returned by the canonical KDA backend after an identity link has been explicitly verified.

This is a one-way mapping to a separate service. It is not a foreign key because the canonical account lives in another database and service boundary.

## Migration

The additive migration is:

`prisma/migrations/20261220160000_add_canonical_account_id/migration.sql`

It adds only the nullable column and its unique index. It does not:
- change existing Website `User.id` values;
- rewrite contribution, validation, profile, session, or consent rows;
- infer or backfill mappings from matching email addresses;
- merge duplicate accounts;
- change Website login or registration.

Use `npm run db:deploy` only after a database backup and a staging rehearsal against a copy of the actual deployed schema. The repository previously had no committed Prisma migration history, so the first migration must be reviewed against the real deployment's migration state before production use. Do not run `prisma migrate reset`, `prisma db push`, or a destructive schema sync against production.

## Required account-linking protocol

A future linking flow must require the user to authenticate to both the existing Website account and the canonical account. The server must verify both credentials/sessions, create the canonical provider link, then write the returned canonical account ID into this field in a transaction. Email equality alone is not proof of control.

If a local account already has a different canonical mapping, or the canonical account is already mapped to another local user, stop and send the case to manual reconciliation. Do not overwrite either mapping automatically.

## Current state

Website authentication remains the local Prisma email/password and session-cookie flow. This migration adds storage capacity only; no accounts are linked and no production data is changed by this code change.
