# Security Architecture

Use least privilege for application, database and infrastructure identities. Keep credentials out of source and logs; commit placeholders only. Validate and authorize every server-side object operation, use explicit workflow transitions, redact provider payloads, use stable idempotency keys, and record financial/security audit events. Financial records are append-only with balanced ledger invariants.

Local services must bind to `127.0.0.1` by default. No real provider mutations or database operations are authorized in the foundation phase. Requirements are preserved in [Security Requirements](../../references/requirements/SECURITY_REQUIREMENTS.md).
