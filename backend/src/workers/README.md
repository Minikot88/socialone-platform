# Worker runtime boundaries

`src/worker.ts` starts a separate Nest application context without an HTTP listener. The BullMQ scheduled-read worker requires all of these conditions.

- Local development or test mode, with `WORKER_SCHEDULED_READS_ENABLED=true`.
- A loopback `REDIS_URL` on `127.0.0.1` using database zero and a dedicated `WORKER_SCHEDULED_READS_PREFIX`.
- A read and schedule registered in the application at `SCHEDULED_READS`.

The local health job completes an event-loop turn and records a fixed completion result in Redis. Its interval is configurable through `WORKER_LOCAL_HEALTH_INTERVAL_SECONDS` and defaults to 300 seconds. The worker validates the shared environment configuration and its registered reads use Redis and the configured provider transport. It opens no PostgreSQL connection. With the local worker already running, run `node dist/worker.js --health-check` from `backend` to enqueue and wait for a health check. The CLI connects only to the local queue producer, and in-flight manual health checks share one queue job. The queue allows one active job per namespace.

The only provider job is a Rexzy game balance read. It requires a separate explicit `WORKER_REXZY_BALANCE_ENABLED=true`, the existing read credentials and the configured static-egress proxy. Its interval defaults to six hours and is configurable from one hour to one day through `WORKER_REXZY_BALANCE_INTERVAL_SECONDS`. Leave the provider flag off until the deployment's tunnel, rate budget and runtime safety have been verified. Restarting the enabled local worker with this provider flag off removes its schedule. The CLI health command does not enable provider work.

Handlers honor an abort signal and may retry a bounded number of times. Queue data carries no destinations, credentials, balances or handler arguments. Purchase, payment, provider mutations, catalog staging and publication are outside this queue's scope.
