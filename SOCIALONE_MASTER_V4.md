# SocialOne Master V4

## Project status

- Requirements approved: product requirements and V49 screen/action inventories are preserved under `references/requirements/`; provider and security requirements are preserved under `references/`.
- Architecture approved: Nuxt 4 + Vue 3 + TypeScript frontend; NestJS + Fastify + TypeScript backend; Prisma ORM and Prisma Migrate; PostgreSQL; Redis/BullMQ; approved infrastructure direction and 29 business domain boundaries.
- Repository foundation: Nuxt 4/Vue 3 frontend, NestJS/Fastify API and worker entry points, Prisma 7 tooling, shared workspace packages, and loopback smoke-test setup in the canonical root. Business domain boundaries remain unimplemented.
- Implementation status: **DEVELOPMENT_ENVIRONMENT_READY**; business features and database engineering are paused.
- Testing status: foundation typecheck, lint, package builds, Prisma validation/generation, unit smoke tests and loopback HTTP smoke tests pass. Legacy test results remain historical and do not validate this architecture.
- Production readiness: **NOT_READY**. No database, provider, deployment, or production authorization is implied.

## Governing documents

`AGENTS.md` defines the active root and authority order. Canonical details are in `docs/architecture/`, `docs/database/`, and the remaining documents indexed in `docs/INDEX.md`. Canonical V49 design reference: https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/

The historical 17-schema and 130-table inventory is a review input rather than a fixed requirement. Keep shared master data singular and preserve financial, access-control, audit, multi-provider and idempotency invariants. No Prisma schema or migration has been implemented in this reset.

## Development pause

The development environment foundation is ready for owner review. Business frontend/backend work, database engineering, provider integration, migrations and features remain paused pending explicit owner approval. Do not create Master V5.
