# Aiven PostgreSQL for shared development

The current backend is FastAPI with SQLAlchemy 2 and psycopg; Alembic owns schema changes. Use the migrations already in `backend/migrations`. The 17-schema/130-table proposal in `SOCIALONE_DATABASE_PHYSICAL_DESIGN.md` is design material and is not an executable migration for this backend. The current app schema is in PostgreSQL `public` and corresponds to the existing Alembic revisions.

The shared target is restricted in code to `socialone-postgres-socialone.e.aivencloud.com:25289/socialone_db`. Runtime must use a separate least-privilege `socialone_app` login; Alembic uses a separately owned `socialone_migrator` login only after the deployment gate and all migration approvals. Read-only checks found neither role on Aiven; `masteradmin` can create objects in `public` and create databases, so it is not accepted as an application identity. This project change does not create roles. The Aiven CA is required and TLS uses `verify-full`; query-string SSL overrides are rejected. Each process defaults to `pool_size=3` plus `max_overflow=2`, for a hard maximum of five pool connections. Configurable `pool_size` is limited to 1–3. Keep the backend bound to loopback; never put the database URL in frontend configuration.

## Connection lifecycle

FastAPI creates one SQLAlchemy `Engine` during app lifespan and calls `engine.dispose()` in `finally` on shutdown. Request handlers use `engine.begin()` or `engine.connect()` context managers; these return connections to the pool and roll back uncommitted work on context exit. Worker tasks also open scoped connections/transactions and dispose short-lived engines where they create them. The current code uses the SQLAlchemy Core connection bridge and does not define an ORM `Session`/`sessionmaker`; session cleanup is therefore not currently applicable. If ORM sessions are introduced with the accepted schema models, make them request/task-scoped with `Session.close()` in `finally` or a context manager, and do not keep a Session on shared app state.

## Prepare credentials and CA locally

1. In Aiven Console, open project `socialone`, service `socialone-postgres`, and download the service CA certificate. Save it as `backend/aiven-ca.pem` on each development machine. Keep it local; this filename is ignored by Git.
2. Copy `backend/.env.example` to `backend/.env` and replace the password placeholder locally. Do not paste the password into chat or commit the file. The migration URL is separate from the runtime URL so the two roles of the application can be gated independently.
3. Install the backend's pinned project dependencies with the repository's normal Python/uv setup. Run commands from `backend/` so the relative CA path resolves as shown.

## Windows PowerShell

```powershell
Set-Location 'D:\git\socialone-platform\backend'
Copy-Item .env.example .env
# Edit .env locally and save the Aiven CA as .\aiven-ca.pem.
uv run --env-file .env alembic current
uv run --env-file .env uvicorn app.main:app --host 127.0.0.1 --port 8000
```

## macOS

```sh
cd /path/to/socialone-platform/backend
cp .env.example .env
# Edit .env locally and save the Aiven CA as ./aiven-ca.pem.
uv run --env-file .env alembic current
uv run --env-file .env uvicorn app.main:app --host 127.0.0.1 --port 8000
```

`alembic current` is read-only. `SOCIALONE_AIVEN_SHARED_DEV=1` opts the application into the exact Aiven runtime target, but connection will remain blocked until the least-privilege `socialone_app` and `socialone_migrator` roles are provisioned and their grants are verified. The deployment gate must remain `SOCIALONE_AIVEN_MIGRATION_DEPLOY=0` until the migration has passed on a separate test PostgreSQL database and its history has been reviewed. Do not use `socialone_db` as a shadow or rehearsal database.

## Migration and verification sequence

1. Use the isolated local QA database `socialone_r2_rehearsal` at `127.0.0.1:55433` for migration rehearsal. Confirm the exact database/user/port identity before writes; do not redirect a test to Aiven. Run `alembic current`, `alembic upgrade head`, then `alembic current` against that test database and run the backend integration suite using the project's guarded QA launcher.
2. Before a central deployment, obtain a verified backup and review the migration SQL and before/after revision history. The current Aiven database was observed empty, and no source SQLite snapshot was present in the project worktree at the time this file was written. Preserve data by supplying and validating the intended SQLite source snapshot before any migration/import if it exists elsewhere.
3. Only after the isolated rehearsal and backup are complete, set `SOCIALONE_AIVEN_MIGRATION_DEPLOY=1` in the local environment and set `SOCIALONE_MIGRATION_DATABASE_URL` to the exact Aiven `socialone_db` URL. Run `uv run --env-file .env alembic current`, record the revision, run `uv run --env-file .env alembic upgrade head`, then run `current` again. Reset the deploy gate to `0` afterwards. Never run `alembic downgrade`, `migrate reset`, `db push`, `DROP`, or `TRUNCATE` as a rollback strategy.
4. Start the API on `127.0.0.1` and check `GET /api/v1/health/database` for a `SELECT 1` connectivity check. `GET /api/v1/ready` also requires an accepted runtime Alembic revision and exactly one `sqlite_imports` receipt; a newly migrated but not imported database is intentionally not ready for customer traffic. Run CRUD/API tests only against the isolated QA target with synthetic data.

## Current rollout blockers

The code supports the Aiven target with separate runtime/migration role guards, but no credential environment file or Aiven CA certificate was provided in this workspace, no Python test environment is installed here, and Docker/PostgreSQL are unavailable for the isolated rehearsal. Read-only checks confirm neither `socialone_app` nor `socialone_migrator` exists on Aiven. The live `socialone_db` was freshly checked and has only `public`, with no application tables, constraints or indexes. Therefore no connection, migration, seed, CRUD, or API integration was run against Aiven, and no claim of end-to-end acceptance is made. The existing Alembic migration chain remains the only executable schema; this change does not invent tables or seed accounts.

## Acceptance snapshot — 2026-12-23

| Area | Status | Evidence / limitation |
|---|---|---|
| Backend framework and migration tool | PASS | Existing FastAPI + SQLAlchemy Core + Alembic retained; no Prisma/NestJS added. |
| Aiven metadata and schema inventory | PASS | Read-only query confirms PG 18.7, database `socialone_db`, only `public`, zero app tables/constraints/indexes, `plpgsql`, about 7.8 MiB; service max 20. |
| Pool configuration | PASS (code/config) | Default pool 3, overflow 2, pool size limited to 1–3; code does not exceed five per process. Runtime test not executed. |
| TLS certificate verification | PASS (configuration only) | Aiven path supplies `sslmode=verify-full` and `sslrootcert`; actual certificate handshake NOT_RUN. |
| Connection lifecycle/session cleanup | PASS (inspection) | Engine disposed on FastAPI lifespan exit; Core connections use context managers. No ORM Session exists today. |
| Aiven least-privilege roles | BLOCKED | `socialone_app` and `socialone_migrator` are absent. `masteradmin` can create databases and objects in `public`; it is not used as runtime by the updated guard. |
| Aiven network exposure | BLOCKED | Aiven IP filter includes `0.0.0.0/0` and `::/0`; no provider network setting was changed. |
| Isolated PostgreSQL test database | BLOCKED | No local PostgreSQL binaries or reachable Docker daemon; no staging target credentials were supplied. |
| Automated tests | NOT_RUN | Python 3.12 exists, but pytest and SQLAlchemy are not installed. Syntax compilation and diff checks only. |
| Staging Alembic upgrade/downgrade, schema/FK/index/CRUD/API/concurrency/recovery | NOT_RUN | Requires accepted physical design and isolated PostgreSQL. |
| Aiven migration/seed/CRUD/API | NOT_RUN | Central database remains unchanged; migration gate stays disabled. |
| Backup/restore acceptance | BLOCKED | Aiven lists a service backup, but no restore drill or source snapshot reconciliation was performed. |
