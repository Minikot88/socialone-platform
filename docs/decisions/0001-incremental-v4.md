# ADR 0001 — Incremental SocialOne V4 migration

Keep the existing loopback server, assets, launchers and SQLite as the cutover
rollback point. The V4 candidate uses a separate loopback port and a PostgreSQL
database named socialone_db. There is no write synchronization between the
legacy app and the candidate. Rehearsal data must be discarded or reconciled
before any cutover.

SQLite 7 maps to a versioned PostgreSQL schema with the original IDs, foreign
keys, history, integer satang and exact provider amount strings. The import
verifies each row and wallet total in a single transaction. SQLite timestamps
written in UTC become TIMESTAMPTZ. The original source stays read-only during
import. Before committing a final cutover, pause legacy writes and take a new
snapshot. After accepting writes in PostgreSQL, export and reconcile them
before reverting to SQLite.

FastAPI receives the existing route contracts during the transition. Keep
authorization, pricing, provider boundaries and wallet behavior in their
existing domain functions, with a narrowly scoped PostgreSQL compatibility
adapter while the routes are migrated to typed contracts and native
transactions. Vue pages can replace individual journeys without switching the
whole site or changing the Electric Blue theme. Redis is ephemeral and no
background task can purchase from a provider.
