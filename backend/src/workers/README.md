# Worker runtime boundaries

`src/worker.ts` is a separate Nest application-context process; it does not open an HTTP listener. These queue processors are reserved, with no processors or business logic yet: `order-processing`, `provider-sync`, `status-sync`, `notifications`, `reconciliation`, and `outbox`. Use BullMQ with explicit idempotency, retry/backoff and dead-letter policy when implementation is authorized.
