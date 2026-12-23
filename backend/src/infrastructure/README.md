# Backend infrastructure boundaries

The API and worker runtimes share infrastructure adapters, created only when separately authorized: `database` (Prisma client and bounded pools), `redis` (connections/cache), `queue` (BullMQ setup), `storage` (R2/object storage), `http` (provider/remote clients), `mail` (delivery adapters), `logging` (Pino), and `telemetry` (OpenTelemetry). Infrastructure adapters own transport and resource lifecycle; domain rules stay in modules.
