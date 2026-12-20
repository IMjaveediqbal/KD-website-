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

The current Prisma User model already stores email, passwordHash, username, role, status, and Session records. Public registration relies on the CONTRIBUTOR default. The current Role enum contains CONTRIBUTOR, VALIDATOR, RESEARCHER, EXPERT, ADMIN, and SUPER_ADMIN.

Gaps to address before this schema is promoted:

1. Add MODERATOR, DATA_STEWARD, and AUDITOR to the role model.
2. Add contributorLevel with a non-negative constraint and default 0.
3. Add explicit identity-provider links for Firebase identities and canonical account IDs.
4. Reconcile KD Website User/Session with the canonical backend account/session model.
5. Expose the shared identity/session exchange needed by the separate Admin Panel BFF.
6. Ensure role promotion updates the same User record and does not provision a second AdminUser.
7. Add permission checks and immutable audit reasons/events for role changes.
8. Add migration tests and account reconciliation. Never merge accounts by email alone.

## Session and Admin Panel integration

The current KD Website session cookie is host-only. A separately deployed Admin Panel cannot assume it will receive that cookie. Do not copy the cookie into localStorage or browser JavaScript, and do not weaken cookie scope to make it work.

Use a shared identity/session service with a server-side authorization-code exchange and an Admin Panel BFF. The browser receives only a host-only HttpOnly session cookie for the Admin Panel origin. The canonical backend checks role and permission on every protected API operation.

## Migration safeguards

- Preserve Website user IDs, Firebase UIDs, source-provider subjects, password hashes, session provenance, contributions, and consent history.
- Never merge accounts by matching email alone.
- Link identities only after proof of control of both identities or a controlled, audited operator procedure.
- Keep Firebase operational until parity, reconciliation, security, and rollback gates pass.
- No big-bang cutover or destructive migration is authorized by this document.


## Required Website migration sequence

The Website currently authenticates against its own Prisma `User` and `Session` tables. That is still a separate credential/session authority; this PR has not switched Website login to the canonical backend.

The safe migration must preserve existing Website user IDs and every contribution, profile, validation record, consent field, and audit relationship:

1. Add an explicit unique `canonicalAccountId` mapping to the Website user record and a non-negative `contributorLevel`. Extend the local role enum only for display compatibility; canonical permissions remain authoritative.
2. Create a migration baseline or verified additive migration for the actual deployed Prisma schema. Do not run `prisma migrate reset` or destructive `db push` against a database containing user data.
3. Produce a reconciliation report for Website users, Firebase identities, canonical accounts, duplicate emails, username collisions, and orphaned records.
4. Link accounts only with proof of control of both identities (for example, successful canonical sign-in plus successful legacy-password verification) or an audited operator process. Email equality alone is not proof.
5. For a Website account that has no canonical account, allow a controlled first-login migration using the existing password only after verifying the legacy bcrypt hash. Create a canonical CONTRIBUTOR account, then record the canonical ID mapping.
6. If a canonical account already exists but the supplied credentials do not prove control of both records, stop and require manual reconciliation. Never silently merge.
7. Replace the Website's local login authority with a server-only BFF session to the canonical API. Keep existing local user IDs as foreign-key owners until a separately reviewed data migration says otherwise.
8. Make every protected Website API request refresh canonical account status and role/permissions. A role change or revoked canonical session must deny the next protected request.
9. Test rollback, backups, account linking, password upgrade, suspended users, duplicate emails, and contribution ownership before production cutover.

**Current state:** the local Prisma login/register/session routes remain active. No production account was linked, migrated, or modified by the architecture work. The next Website implementation task is the additive identity mapping and migration rehearsal—not a blind replacement of the current login route.
