# KD Website — Shared Identity and Contributor Progression

## Product boundary

KD Website is the public and contributor-facing web application. KDA Android is the offline-first capture client. KDA Admin Panel is a separate, dark-first administrative web application. The three applications target one canonical backend and one logical KDA account per person.

## Target behavior

- Public self-registration creates CONTRIBUTOR only.
- The same account credentials are used in KD Website and KDA Admin Panel.
- Promotion changes the role on the same account; it does not create a second staff account.
- Contributor Level is a separate progress value, starting at 0. It is not an authorization role.
- Reaching a contributor level never automatically grants VALIDATOR, EXPERT, RESEARCHER, MODERATOR, DATA_STEWARD, AUDITOR, or ADMIN.
- SUPER_ADMIN is bootstrap-controlled.
- Backend authorization is authoritative; frontend route guards are presentation only.

## Current implementation observed

The current Prisma User model stores email, passwordHash, username, role, status, and Session records. Public registration relies on the CONTRIBUTOR default. The canonical backend role vocabulary is VISITOR, CONTRIBUTOR, VALIDATOR, EXPERT, RESEARCHER, MODERATOR, DATA_STEWARD, AUDITOR, ADMIN, and SUPER_ADMIN.

## Identity and migration invariants

- Preserve Website User IDs and all existing foreign keys to Contribution, Profile, ValidationRecord, Session, and AuditLog.
- Preserve Firebase UIDs and provider subjects as opaque identifiers; never use email as an identity key.
- A canonical account mapping is nullable until the user proves control of both identities.
- One provider subject may link to only one Website user.
- One Website user may link multiple providers over time.
- Contributor level is non-negative, starts at 0, and never grants security permissions.
- Role and permissions remain controlled by the canonical backend; the Website role field is transitional/display-only.
- Never merge users or transfer contribution ownership automatically.
- Keep the existing Website login/session flow active until the canonical BFF exchange is implemented and verified.

## Implemented in this stage

The additive schema extension introduces:
- `User.canonicalAccountId`: nullable unique mapping to the canonical backend account ID.
- `User.contributorLevel`: integer defaulting to 0, with a database check preventing negative values.
- `IdentityProviderLink`: unique provider + provider-subject mapping to an existing Website user.
- The full canonical role vocabulary for compatibility; this does not make Website role values authoritative.

The SQL migration adds columns, indexes, a check constraint, and the identity-link table. It does not update existing users, change passwords, move sessions, or rewrite contribution foreign keys.

## Migration execution safeguards

**Important:** this repository did not contain a committed Prisma migration history at the time this migration was authored. The new SQL is an additive migration for a database that already has the expected pre-existing Website schema. It is not a complete fresh-database baseline.

Before any environment applies it:
1. Take and verify a restorable database backup.
2. Confirm the deployed `User` table and PostgreSQL `Role` enum match the expected schema.
3. Rehearse on a disposable clone of the deployed schema.
4. Verify existing User IDs, contribution counts, profile counts, validation records, sessions, and audit records are unchanged.
5. Confirm the migration can be safely re-run; all added columns/indexes/table/constraint are guarded.
6. Run `prisma/tests/verify_identity_mapping.sql` against the disposable clone and retain the output with the migration rehearsal evidence.
7. Do not run `prisma migrate reset`, destructive `db push`, or production migrations from this development PR.

A separate baseline/reconciliation task is required before adopting Prisma Migrate as the production migration authority.

## Next integration stages

1. Add a reconciliation-only report for Website users, Firebase UIDs, canonical accounts, duplicate emails, username collisions, and orphaned records.
2. Implement proof-of-control linking. A successful canonical login plus successful verification of the legacy Website password may be used; matching email alone is never proof.
3. For an unlinked Website account, perform controlled first-login migration only after verifying the existing bcrypt hash. Create or resolve the canonical CONTRIBUTOR account, then persist the canonical ID mapping transactionally.
4. If a canonical account already exists but the user cannot prove control of both records, stop and require manual reconciliation.
5. Implement server-only BFF sessions and a one-time authorization-code exchange for the separate Admin Panel. Never expose canonical bearer tokens to browser JavaScript or localStorage.
6. Re-check canonical account status and permissions on every protected request. A role change or revoked canonical session must deny the next protected request.
7. Keep Android Firebase Auth, Room rows, queued audio, and contribution ownership intact until the separate Android migration has passed equivalent verification.
