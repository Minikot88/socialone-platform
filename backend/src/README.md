# Backend source map

`main.ts` starts the loopback API runtime. `worker.ts` starts the separate worker application context. `modules/` contains the 29 domain boundaries; `infrastructure/` contains shared adapters; `common/`, `config/`, and `health/` hold framework cross-cutting, configuration, and the minimal health endpoint. `prisma/` is the only schema/migration authority.

## Direct Aiven database development

The owner approved direct native macOS development against Aiven PostgreSQL and waived Local PostgreSQL/Docker rehearsal. Prisma Migrate is the only schema authority. Copy `.env.example` to ignored `.env` and `.env.migrate.example` to ignored `.env.migrate` only after the owner creates `socialone_app` and `socialone_migrator` in Aiven Service User Management and supplies their distinct credentials. As Aiven administrator, grant CONNECT on `socialone_db` to both roles and temporarily grant CREATE on the database to `socialone_migrator` for the initial creation of application schemas. Revoke that database-level CREATE after the initial migration. The migration URL uses `schema=system`, `sslmode=verify-full` and the authorized CA path. Run `pnpm db:migrate:deploy` only with the approved migration credentials and migration authorization.

Runtime and migration URLs use separate roles. Runtime validation permits only `socialone_app`; Prisma CLI config permits only `socialone_migrator`. Remote runtime TLS requires the recovered CA, certificate verification and hostname verification. Runtime pool default is 3 connections per API instance; keep the total deployment budget within Aiven's 20 connection limit. Migration DDL grants runtime table permissions without runtime DDL. Do not use `masteradmin` as an application or migration account.

`/health/database` is the database health endpoint. It returns only a sanitized status and does not expose connection details. The Prisma pool is shared per runtime process. Docker/Kubernetes/container files, if added for deployment, remain inactive during native macOS development.
