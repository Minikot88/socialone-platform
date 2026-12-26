# SocialOne Platform

SocialOne is a TypeScript monorepo foundation for the approved marketplace architecture. The development environment foundation is configured and validated; business features and database implementation remain paused.

- Frontend target: Nuxt 4, Vue 3 and TypeScript.
- Backend target: NestJS with Fastify, TypeScript and Prisma.
- Data target: PostgreSQL with Prisma Migrate as migration authority.
- Background target: Redis and BullMQ.
- Local services bind to loopback.

## Local development

Use a Node.js version supported by `package.json` and pnpm 11.25.0. In Windows PowerShell, run `pnpm.cmd install --frozen-lockfile` from `D:\git\socialone-platform`. Run `pnpm.cmd --filter @socialone/frontend dev` and `pnpm.cmd --filter @socialone/backend dev:api` in separate terminals after restoring the required local configuration. Browse Nuxt at `http://127.0.0.1:3000` and check Nest health at `http://127.0.0.1:3001/v1/health`.

The Prisma schema and migration authority live in `backend/prisma`. The Prisma CLI requires `DIRECT_URL` even for offline validation and generation. A loopback placeholder such as `postgresql://socialone_migrator@127.0.0.1:9/socialone_db?schema=system` works for `prisma:validate` and `prisma:generate`. Use the approved TLS-verified migration connection for Aiven history and schema drift checks.

Foundation validation commands: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:frontend`, `pnpm test:e2e`, `pnpm build`, and `pnpm --filter @socialone/backend prisma:validate` / `prisma:generate`.

Start with [the Master V4](SOCIALONE_MASTER_V4.md), [the architecture docs](docs/INDEX.md), and preserved requirements under `references/`. This foundation does not connect to the real database, call providers, deploy, or claim legacy acceptance.
