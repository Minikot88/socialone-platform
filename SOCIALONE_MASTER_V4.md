# SocialOne Master V4

## Project status

- Requirements approved: product requirements and V49 screen/action inventories are preserved under `references/requirements/`; provider and security requirements are preserved under `references/`.
- Architecture approved: Nuxt 4 + Vue 3 + TypeScript frontend; NestJS + Fastify + TypeScript backend; Prisma ORM and Prisma Migrate; PostgreSQL; Redis/BullMQ; approved infrastructure direction and 29 business domain boundaries.
- Repository foundation: Nuxt 4/Vue 3 frontend, NestJS/Fastify API and worker entry points, Prisma 7 tooling, shared workspace packages, and loopback smoke-test setup in the canonical root. Business domain boundaries remain unimplemented.
- Implementation status: **DEVELOPMENT_ENVIRONMENT_READY**; native macOS Node.js/pnpm development is approved, with Aiven PostgreSQL `socialone_db` as the primary development database.
- Database status: **AIVEN_DATABASE_MIGRATION_COMPLETE** and **DATABASE_STRUCTURE_VERIFIED**; NestJS `/health/database` passed against Aiven using the owner-approved Development-only `masteradmin` exception.
- Testing status: foundation typecheck, lint, package builds, Prisma validation/generation, unit smoke tests and loopback HTTP smoke tests pass. Legacy test results remain historical and do not validate this architecture.
- Production readiness: **NOT_READY**. Aiven is authorized for development database work only; no provider operation or application deployment is authorized.

## Governing documents

`AGENTS.md` defines the active root and authority order. Canonical details are in `docs/architecture/`, `docs/database/`, and the remaining documents indexed in `docs/INDEX.md`. Canonical V49 design reference: https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/

The owner approved the existing 17-schema / 130-table baseline. Prisma models and the initial migration in `backend/prisma/` were applied to Aiven using `prisma migrate deploy`. Owner waived local PostgreSQL/Docker rehearsal and local acceptance as prerequisites. Native macOS Node.js/pnpm is the development runtime; Prisma Migrate is the only schema authority. Preserve shared master data and financial, access-control, audit, multi-provider and idempotency invariants. The owner approved `masteradmin` for both runtime and migration as a Development-only exception; separate `socialone_app` and `socialone_migrator` roles remain a Production Release prerequisite.

## Development status

Direct Aiven preflight confirmed a managed backup point before migration. Two initial attempts failed with zero applied application DDL; Prisma Migrate marked both rolled back, the SQL defects were corrected, and the final `prisma migrate deploy` succeeded. Read-only PostgreSQL catalog verification found 17 application schemas, 130 business tables, 130 PK, 225 FK, 218 CHECK constraints, 101 unique indexes and 225 non-unique indexes. All application schemas and tables are owned by `masteradmin`. Prisma status reports the database up to date and Prisma schema diff reports no difference. NestJS runtime `/health/database` passed with verified CA/hostname TLS and pool maximum 3; afterward no `socialone-api` or `masteradmin` sessions remained. Database size was 17,659,583 bytes; service limit is 20 connections. `public.newtable` remains present with 0 rows. The listed managed backup point was `2026-12-23 19:13:39 UTC`; restore was not tested. Local PostgreSQL checks were **SKIPPED_BY_OWNER**. The owner-approved `masteradmin` exception retains owner-level DDL and CREATEROLE is false; it is Development-only and must end before Production Release. No push or deployment occurred. Do not create Master V5.
