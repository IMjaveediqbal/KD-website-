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

## Development

Requirements: Node.js 24 (see `.nvmrc`) and npm.

```bash
npm ci                 # install the exact versions in package-lock.json
cp .env.example .env   # then fill in local values; .env is git-ignored
npx prisma generate
npm run dev
```

Checks (the same ones CI runs):

```bash
npm run lint
npm run typecheck
npm run build
```

Dependencies are pinned to exact versions and locked in `package-lock.json`. To upgrade a dependency, change its version on purpose in a PR, so CI verifies the new version before it reaches `main`.