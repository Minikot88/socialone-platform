# SocialOne Master V4

## Project status

- Requirements approved: product requirements and V49 screen/action inventories are preserved under `references/requirements/`; provider and security requirements are preserved under `references/`.
- Architecture approved: Nuxt 4 + Vue 3 + TypeScript frontend; NestJS + Fastify + TypeScript backend; Prisma ORM and Prisma Migrate; PostgreSQL; Redis/BullMQ; approved infrastructure direction and 29 business domain boundaries.
- Repository foundation: Nuxt 4/Vue 3 frontend, NestJS/Fastify API and worker entry points, Prisma 7 tooling, shared workspace packages, and loopback smoke-test setup in the canonical root. Business domain boundaries remain unimplemented.
- Implementation status: **DEVELOPMENT_ENVIRONMENT_READY**; native macOS Node.js/pnpm development is approved, with Aiven PostgreSQL `socialone_db` as the primary development database.
- Testing status: foundation typecheck, lint, package builds, Prisma validation/generation, unit smoke tests and loopback HTTP smoke tests pass. Legacy test results remain historical and do not validate this architecture.
- Production readiness: **NOT_READY**. Aiven is authorized for development database work only; no provider operation or application deployment is authorized.

## Governing documents

`AGENTS.md` defines the active root and authority order. Canonical details are in `docs/architecture/`, `docs/database/`, and the remaining documents indexed in `docs/INDEX.md`. Canonical V49 design reference: https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/

The owner approved the existing 17-schema / 130-table baseline. Prisma models and the initial migration are in `backend/prisma/`; they have not yet been applied to Aiven. The owner explicitly approved direct Aiven migration and waived local PostgreSQL/Docker rehearsal and local acceptance as prerequisites. Native macOS Node.js/pnpm is the development runtime; Prisma Migrate is the only schema authority. Preserve shared master data and financial, access-control, audit, multi-provider and idempotency invariants. Do not use `masteradmin` as an app or migration role.

## Development pause

Direct Aiven preflight on 2026-12-23 confirmed service `socialone-postgres` running PostgreSQL 18.7, no existing application schemas/tables, and `public.newtable` still present with 0 rows. A managed backup point is listed at 2026-12-23 19:13:39 UTC. The migration is currently **BLOCKED**: Aiven has no `socialone_app` or `socialone_migrator` service users, `masteradmin` lacks CREATEROLE, and the connected Aiven toolset has no service-user creation operation. The owner must create both service users in Aiven Console and provide their credentials through ignored local environment files before `prisma migrate deploy`. As Aiven administrator, grant CONNECT to both and temporarily grant CREATE on `socialone_db` to `socialone_migrator` so the initial Prisma migration can create its 17 application schemas; revoke that database-level CREATE after migration. The migrator then owns the application schemas, while the migration grants runtime table access and removes runtime DDL. Local PostgreSQL checks were **SKIPPED_BY_OWNER**. Never drop/reset the database or alter `public.newtable`. No Aiven migration, push, or deployment has occurred. Do not create Master V5.
