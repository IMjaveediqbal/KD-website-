# Canonical platform boundary

**Status:** transition policy for the KD Website. This document describes the approved target and the current gap; it does not claim that the website is already connected to the canonical backend.

## System of record

The KDA Canonical Backend is the only service allowed to own and mutate canonical platform records. Its PostgreSQL database is the single authoritative structured database for:

- contributor and administrator identity links and lifecycle;
- consent evidence and consent state;
- source contributions, audio metadata, validation and curated revisions;
- synchronization receipts, audit events, and operational jobs.

Private audio binaries live in private object storage. PostgreSQL stores their stable object references and verification metadata. The website must not access either PostgreSQL or the object-storage provider directly from browser code.

## Website boundary

The KD Website is a separately deployed web client / backend-for-frontend. Its server-side route handlers may authenticate the browser session, validate input, call the canonical API, and shape a website-safe response. They must not independently create canonical contributions, validate records, make consent decisions, or maintain a competing copy of canonical user or dataset state.

All new canonical-data features must use the canonical API under `/api/v1`. Do not add new Prisma models or direct Prisma writes for canonical identity, contribution, consent, audio, validation, or dataset state.

## Current implementation gap

The current `main` branch still contains a Prisma schema and route handlers that directly read and write users, sessions, and contributions. Those tables are **not** the canonical backend database and must be treated as a legacy website-owned store during transition. The presence of a PostgreSQL `DATABASE_URL` in the website does not mean the website shares the canonical database.

Do not remove or disable the legacy routes until equivalent canonical API capabilities, identity/session exchange, data reconciliation, and a rollback plan are implemented and verified. In particular, do not silently redirect login to an endpoint that does not yet exist.

## Safe migration sequence

1. Inventory every website route, server action, Prisma model, storage call, and scheduled task that reads or writes platform data.
2. Map each operation to an implemented canonical API operation. A planned OpenAPI path is not proof that the backend route exists.
3. Establish verified identity linking. Never join accounts by matching email or display name alone; preserve Firebase/provider subject provenance.
4. Implement and test server-side API adapters and browser-session to canonical-session transport.
5. Migrate read paths first, with source and freshness visible where applicable; then migrate writes with idempotency and audit.
6. Backfill with immutable source IDs and a migration ledger; reconcile counts, ownership, consent eligibility, and media checksums.
7. Run staging and opt-in pilot cohorts with rollback. Retire legacy Prisma write paths only after explicit approval.

## Security and reliability requirements

- No database credentials, provider credentials, or privileged access tokens in browser bundles.
- Server-side authorization is authoritative; UI role checks are presentation only.
- Use HTTPS outside loopback development, bounded request timeouts, no-store for authenticated data, safe structured errors, and correlation/request IDs.
- Mutations use stable client IDs and idempotency keys. Reusing a key with a different payload is a conflict.
- Never mark audio synced based only on object existence or upload completion. The backend must verify bytes/size/checksum, durably commit consent and contribution metadata, issue a receipt, and Android must persist that receipt transactionally before local cleanup.
- Firebase remains in staged compatibility/migration mode until parity, reconciliation, security review, monitoring, backup/restore, rollback, and an explicit go/no-go decision are complete.

## Environment variables

- `KDA_API_BASE_URL`: server-only canonical API origin (for example, local loopback in development). Production must use HTTPS.
- Legacy `DATABASE_URL` and storage variables are transitional and must not be expanded to support new canonical features. Remove them only after the migration plan is completed and approved.

## Release gate

The website must display an explicit unavailable/error state when the canonical API is unreachable. It must never fall back to stale Prisma data or fabricated metrics while presenting them as canonical production data.
