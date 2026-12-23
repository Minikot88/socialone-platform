# SocialOne Platform

SocialOne is a TypeScript monorepo foundation for the approved marketplace architecture. The development environment foundation is configured and validated; business features and database implementation remain paused.

- Frontend target: Nuxt 4, Vue 3 and TypeScript.
- Backend target: NestJS with Fastify, TypeScript and Prisma.
- Data target: PostgreSQL with Prisma Migrate as migration authority.
- Background target: Redis and BullMQ.
- Local services bind to loopback.

## Local development

Use Node.js 24 and pnpm 11.25.0 as pinned by the workspace. Run `pnpm install --frozen-lockfile`, then `pnpm dev` commands from the relevant workspace. The Nuxt app uses `http://127.0.0.1:3000`; the Nest API health endpoint uses `http://127.0.0.1:3001/health`. `psql` is available from Homebrew's keg-only `libpq` at `/opt/homebrew/opt/libpq/bin`.

The Prisma schema and migration authority live in `backend/prisma`. Prisma validation and client generation use only a local fallback URL; no database connection or migration is performed by foundation checks. Keep Aiven credentials out of local examples and do not run database commands without separate approval.

Foundation validation commands: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:frontend`, `pnpm test:e2e`, `pnpm build`, and `pnpm --filter @socialone/backend prisma:validate` / `prisma:generate`.

Start with [the Master V4](SOCIALONE_MASTER_V4.md), [the architecture docs](docs/INDEX.md), and preserved requirements under `references/`. This foundation does not connect to the real database, call providers, deploy, or claim legacy acceptance.
