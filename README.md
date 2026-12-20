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

## Status

Initial website repository.

## Shared identity and role progression

The target KDA architecture uses one logical account and one credential authority across KD Website, KDA Android, and the separate KDA Admin Panel. Public registration creates CONTRIBUTOR only. Promotion changes authorization on the same account; it does not create a second staff account or password.

Contributor Level (Level 0, Level 1, Level 2, etc.) is separate from the security role. A level never grants permissions automatically. Role changes are explicit, backend-authorized, and audited.

See [Identity and progression](docs/identity-and-progression.md) for the current implementation gap and staged migration requirements. Firebase remains transitional until the canonical backend migration gates pass.


## Canonical account mapping

The Website schema has an additive, nullable `canonicalAccountId` mapping to the shared KDA identity service. Existing Website user IDs and contribution ownership remain unchanged; no account is linked by matching email alone. See [the mapping and migration guide](docs/identity/canonical-account-mapping.md) before running any database migration.
