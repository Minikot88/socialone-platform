# Backend source map

`main.ts` starts the loopback API runtime. `worker.ts` starts the separate worker application context. `modules/` contains the 29 domain boundaries; `infrastructure/` contains shared adapters; `common/`, `config/`, and `health/` hold framework cross-cutting, configuration, and the minimal health endpoint. `prisma/` is the only schema/migration authority.

## Direct Aiven database development

The owner approved direct native macOS development against Aiven PostgreSQL and waived Local PostgreSQL/Docker rehearsal. Prisma Migrate is the only schema authority. The approved initial migration has been applied and verified on Aiven. The owner approved the existing `masteradmin` account as a Development-only exception for both runtime and migration; separate least-privilege roles remain required before Production. `.env` and `.env.migrate` are ignored and contain the recovered credential in URL-safe form. The migration URL uses `schema=system`, `sslmode=verify-full` and the authorized CA path.

Runtime and migration URLs are separate environment values even during the Development-only same-account exception. Runtime validation and Prisma CLI config allow `masteradmin` only when `NODE_ENV=development`. Remote runtime TLS requires the recovered CA, certificate verification and hostname verification. Runtime pool default is 3 connections per API instance; keep the total deployment budget within Aiven's 20 connection limit. The masteradmin exception retains owner-level DDL and must not be used in Production.

`/health/database` is the database health endpoint. It returns only a sanitized status and does not expose connection details. The Prisma pool is shared per runtime process. Docker/Kubernetes/container files, if added for deployment, remain inactive during native macOS development.
