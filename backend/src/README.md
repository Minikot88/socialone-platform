# Backend source map

`main.ts` starts the loopback API runtime. `worker.ts` starts the separate worker application context. `modules/` contains the 29 domain boundaries; `infrastructure/` contains shared adapters; `common/`, `config/`, and `health/` hold framework cross-cutting, configuration, and the minimal health endpoint. `prisma/` is the only schema/migration authority.
