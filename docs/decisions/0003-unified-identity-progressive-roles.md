# ADR 0003: One identity with progressive roles

- **Status:** Accepted product direction; implementation in progress.
- **Date:** 2026-12-20
- **Supersedes:** ADR 0002's separate administrator credential boundary.

## Decision

Every person has one canonical User account and one credential identity across KDA Android, KD Website, and KDA Admin Panel. Public registration creates only CONTRIBUTOR at contributorLevel 0. Administrators promote the existing User record; they do not create another staff account or password.

The Admin Panel remains a separate website and deployment. It is not an Admin route inside Android. The public website and Android app are contributor-facing; the Admin Panel is a privileged interface.

Each application may issue a host-only session for security. A separate session is not a separate identity. Cross-host SSO must use a trusted identity authority and authorization-code + PKCE; do not share cookies across domains, pass passwords between apps, or store bearer tokens in browser JavaScript.

## Level and role

- contributorLevel is a progress indicator only. It starts at 0 and is never an authorization input.
- role is a server-controlled permission assignment.
- Contribution count or level never automatically grants validation, research, moderation, audit, or administration privileges.
- The first implementation uses one primary role per account and derives permissions on the server.

## Roles

CONTRIBUTOR, VALIDATOR, EXPERT, RESEARCHER, MODERATOR, DATA_STEWARD, AUDITOR, ADMIN, SUPER_ADMIN.

VISITOR is unauthenticated/public state, not a registered role.

## Promotion authority

- ADMIN may promote/demote existing accounts to CONTRIBUTOR, VALIDATOR, EXPERT, RESEARCHER, MODERATOR, DATA_STEWARD, and AUDITOR.
- SUPER_ADMIN may perform those promotions and appoint/revoke ADMIN accounts.
- ADMIN cannot modify ADMIN or SUPER_ADMIN accounts and cannot assign ADMIN or SUPER_ADMIN.
- No client application can assign SUPER_ADMIN. Initial SUPER_ADMIN bootstrap is a controlled CLI operation that promotes an existing account.
- A role change requires a meaningful reason and an append-only audit event containing actor, target, previous role, new role, timestamp, and outcome.
- Self-promotion and self-review are prohibited.

## Authentication

The existing public email/password login and session are the common account login. Admin authorization is derived from the same User.role. The old separate AdminAccount password login is retired. The Admin Panel will use trusted SSO/session exchange with the canonical identity authority; it must not maintain a second password database.

## Legacy migration

AdminAccount, AdminSession, and AdminAuditLog are legacy records. They are not authoritative identities or credentials after this decision.

- Existing AdminAccount password hashes are invalidated by the migration.
- Do not auto-link an old AdminAccount to a User by email alone.
- Use an explicit verified identity-linking process and preserve old IDs and audit attribution.
- The canonicalUserId link is optional until the person has been verified.
- Old admin sessions must not authorize requests after the shared-session change.
- Keep legacy tables until all foreign-key and audit references are migrated and reconciliation is complete.

## Security

- Deny by default; backend checks role and permissions on every privileged request.
- Public registration and profile updates cannot set role or contributorLevel.
- Admin and Super Admin require MFA before production; step-up authentication is required for high-risk actions.
- Browser sessions are HttpOnly, Secure in production, SameSite, host-only, and revocable.
- CSRF/origin checks, rate limits, audit logging, and session revocation remain mandatory.
- The Admin Panel uses the canonical API only; no direct database, Firebase, or object-storage access.

## Migration and rollout

This ADR does not authorize production cutover. Run schema and data migration tests, identity-linking tests, role-policy tests, session revocation tests, and cross-application SSO tests in staging. Preserve rollback and reconciliation evidence before deployment.
