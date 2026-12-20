# Canonical Firebase Authentication — Website Integration

## Scope

This change adds an opt-in Website integration with the canonical KDA backend. It does not switch production authentication by default.

- Firebase Authentication is the shared credential provider.
- The Website sends the Firebase ID token to its own server route.
- The Website server exchanges the token with the canonical backend; browser code never receives the canonical backend session token.
- The canonical backend session is stored only in an HttpOnly, SameSite=Lax cookie.
- The Website resolves its existing local profile through `User.canonicalAccountId`; existing contribution and profile ownership remain attached to the same Website User ID.
- New verified Firebase identities receive a Website profile with the canonical account ID and default CONTRIBUTOR role.
- Existing Website users whose email already exists but has no canonical mapping are rejected with a clear legacy-linking requirement. Email equality is not used to link accounts.
- The legacy Website login/session path remains available while the feature flag is disabled.

## Required environment

Set these values in the Website deployment only after the canonical backend and Firebase project have been configured:

- `NEXT_PUBLIC_KDA_CANONICAL_AUTH_ENABLED=true`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `KDA_CANONICAL_API_URL` (server-only URL)

The Firebase public web config is not a service-account secret. Never expose Firebase Admin credentials or backend database credentials to the browser.

The backend must use the same Firebase project ID and have its Firebase Admin credentials configured. The Website requires verified email before it provisions a Website profile.

## Rollout

1. Keep the feature flag false until staging is configured.
2. Apply the canonical backend migration to a disposable/staging database and verify it.
3. Confirm Firebase Web and Android clients use the same Firebase project.
4. Test new-account registration, email verification, token exchange, Website profile provisioning, session refresh, and logout in staging.
5. Test a legacy Website email collision. It must return a linking-required response and must not merge or modify the legacy account.
6. Implement and test the separate verified legacy account-linking workflow before migrating existing users.
7. Only then enable the feature flag in a controlled staging deployment and later production.

## Data safety

This integration does not update or delete existing Website users, password hashes, sessions, contributions, profiles, validation records, or consent evidence. It does not alter Android Room data, queued audio, or local audio files. It does not grant privileged roles. Canonical role and level values come from the backend; new identities are always provisioned as CONTRIBUTOR level 0.
