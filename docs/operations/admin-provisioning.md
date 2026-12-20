# Account and administrator provisioning

## Public registration

Every person registers through the ordinary public registration flow. The server creates one canonical User account:

    Register → User account → CONTRIBUTOR (Level 0)

The public form never accepts a role. Registration and login use the same credentials for every role.

## Promotion of an existing account

An authorized ADMIN or SUPER_ADMIN searches for an existing contributor in the separate KDA Admin Website and promotes that exact User record.

    Existing contributor → Admin Website promotion → same User ID
    → refreshed authorization → new permissions

The user's email, username, password, and account ID remain unchanged. Promotion does not create a second staff account, reset the password, or send an invitation email.

## Authority

- ADMIN can promote/demote existing contributors to VALIDATOR, EXPERT, RESEARCHER, MODERATOR, DATA_STEWARD, and AUDITOR.
- SUPER_ADMIN can perform those promotions and appoint/revoke ADMIN accounts.
- ADMIN cannot modify ADMIN/SUPER_ADMIN accounts or grant ADMIN/SUPER_ADMIN.
- No application endpoint can grant SUPER_ADMIN.
- Initial SUPER_ADMIN is bootstrapped by a trusted operator using an existing account.

## Initial Super Admin bootstrap

1. The intended owner first creates an ordinary contributor account through public registration.
2. Apply database migrations and generate the Prisma client.
3. From a trusted operator environment, set SUPER_ADMIN_EMAIL to the exact registered account email and CONFIRM_SUPER_ADMIN_BOOTSTRAP=YES.
4. Run npm run admin:bootstrap-super-admin.
5. The script refuses to run if the account does not exist, is inactive, or a SUPER_ADMIN already exists. It changes the existing User.role and writes a bootstrap audit event. It never creates a second identity or handles a password.

Never put credentials or database secrets in source control. Use a protected operator environment and remove temporary environment variables after execution.

## Legacy administrator data

AdminAccount/AdminSession/AdminAuditLog are legacy structures. The old AdminAccount password hashes are invalidated; they are not a valid login path. Existing legacy administrator records must be linked to canonical User records only after verified identity proof. Do not merge by email alone. Preserve old IDs, audit references, and migration provenance until the historical references are safely reconciled.

## Security requirements

- Role and contributorLevel are server-owned fields.
- Profile updates cannot set or change role or contributorLevel.
- Promotion requires an authenticated actor, current trusted role, target User ID, permitted transition, and meaningful reason.
- Role changes and privileged operations are audited.
- User sessions resolve the current role from the canonical User record, so promotion and demotion apply without creating new credentials.
- Admin and Super Admin require MFA before production; step-up authentication is required for sensitive operations.
- Every privileged API checks authorization server-side; UI route guards are not a security boundary.
- The separate Admin Panel uses trusted SSO and the canonical API. It must not connect directly to the database or Firebase.

## Rollout gates

Do not deploy this change until Prisma schema validation, fresh migration tests, migration-from-existing-data tests, authorization tests, session revocation tests, and the Admin Panel SSO/API integration plan have been reviewed.
