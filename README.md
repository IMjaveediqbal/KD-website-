# KD Website

A website-first platform for building, validating, exploring, and contributing to a high-quality Khowar language dataset.

## Vision

KD Website is designed as the web foundation for Khowar language data collection and future Khowar AI research.

### Core areas
- Khowar words and meanings
- Sentences and translations
- Audio contributions
- Dictionary and dataset search
- Community discussion and voting
- Expert validation
- Contributor profiles and progress
- Dataset statistics
- Research/API-ready data architecture

## Product principles
- Native Khowar language preservation
- Accuracy before quantity
- Transparent validation
- Respect for dialect and uncommon/local vocabulary
- Privacy and responsible data licensing
- Mobile-first responsive design
- No fake or mock production data

## Architecture

KDW follows a modular-monolith architecture: one deployable application with clear domain boundaries, server-side application services, and replaceable infrastructure adapters. This keeps the first release maintainable while allowing future capabilities to be added without redesigning the whole platform.

Start here:
- [Platform architecture](docs/architecture/README.md)
- [ADR 0001: Modular monolith](docs/decisions/0001-modular-monolith.md)
- [ADR 0002: Legacy identity boundary](docs/decisions/0002-identity-and-admin-boundaries.md)
- [ADR 0003: Unified identity and progressive roles](docs/decisions/0003-unified-identity-progressive-roles.md)
- [Implementation roadmap](docs/product/implementation-roadmap.md)
- [Administrator provisioning and security](docs/operations/admin-provisioning.md)
- [Database migrations and deployment](docs/operations/database-migrations.md)

## Current product direction

- Public website for discovery and project information.
- Ordinary account registration, login, and contributor workspace.
- One canonical user account and one credential identity across Android, the public website, and the separate KDA Admin Website.
- Public registration creates only CONTRIBUTOR at Level 0. Admins promote the existing account; contributor level is not authorization.
- The Admin Panel is a separate application. Its server-side permissions come from the canonical user role.
- Original Khowar submissions and their provenance must remain preserved.
- Production statistics must come from real records, never fabricated sample data.

## Status

Architecture baseline established on the development branch. Unified identity and progressive role authorization are being implemented; the old separate AdminAccount login is being retired through a staged migration. Prisma ORM 7.10.1 is pinned with the PostgreSQL driver adapter. GitHub Actions currently verifies Prisma generation/schema validation, fresh PostgreSQL migrations, regression tests, TypeScript typechecking, and the Next.js production build. Production storage, backup/restore, deployment configuration, and full account-lifecycle tests remain pending.
