# Account Reconciliation Report (Read Only)

## Purpose

Produce a safe inventory of KD Website accounts before linking them to canonical KDA accounts or Firebase identities.

## Run

```bash
npm run test:reconciliation
npm run reconcile:report
```

The report is written to standard output. Redirect it to a protected location only when necessary:

```bash
npm run reconcile:report > reconciliation-report.json
```

Treat the output as confidential operational data because it contains internal Website user IDs.

## What it checks

- Normalized duplicate email groups (trimmed, case-insensitive).
- Normalized duplicate username groups (trimmed, case-insensitive).
- Presence of a canonical account mapping.
- Presence of an explicitly recorded Firebase provider link.
- Per-user counts of contributions, profiles, validation records, and sessions.

Duplicate groups contain SHA-256 fingerprints of normalized email/username values rather than the values themselves. The report never exports email addresses, usernames, password hashes, session tokens/hashes, or Firebase provider subjects.

## What it deliberately does not do

- It does not query the canonical backend or Firebase Admin SDK.
- It does not match accounts by email equality.
- It does not verify canonical account IDs or Firebase provider links against their issuing systems.
- It does not merge accounts, link identities, change passwords, revoke sessions, or transfer contribution ownership.
- It does not make any database writes.

The external systems are explicitly marked `NOT_QUERIED`. A later authenticated reconciliation workflow must query each source using authorized server credentials and require proof of control of both identities before linking.

## Interpretation

- `UNLINKED`: neither canonical mapping nor Firebase provider link is recorded locally.
- `CANONICAL_MAPPING_ONLY`: a canonical ID is present, but there is no local Firebase provider link.
- `FIREBASE_LINK_ONLY`: a Firebase provider link is present, but no canonical ID is recorded.
- `MAPPING_AND_FIREBASE_LINK_PRESENT`: both local records exist. This is still not independent proof that the remote mapping is valid.

Any duplicate group requires manual investigation. Do not choose a winning account automatically. Preserve all existing contribution ownership and user IDs.
