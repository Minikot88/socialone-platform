# Architecture

## Current backend and database decision — 2026-12-23

The current implementation remains **FastAPI + SQLAlchemy + Alembic + PostgreSQL**. The approved shared development service is Aiven PostgreSQL `socialone-postgres`, database `socialone_db`; the application stays loopback-only and reads its connection settings from environment variables. SQLAlchemy uses verified TLS with the service CA and a per-process pool default of `pool_size=3`, `max_overflow=2` (maximum five connections). Runtime and migration identities are separate; the runtime identity must have least privilege. Do not introduce NestJS, Prisma, PgBouncer, or a second DDL system in this phase.

The 17 schemas and 130 table entries in the database design files remain a proposed target to review against current migrations and API contracts. Initial SQLAlchemy metadata now covers 51 tables in `master`, `media`, `identity`, `access`, `catalog`, and `system`; Alembic revisions 0033–0036 create the 17 namespaces and these six-domain foundations. The other 11 schemas remain empty in source models pending their domain revisions. None of these revisions has been applied to Aiven. Central deployment remains gated on physical-design acceptance, isolated staging upgrade and recovery/rollback evidence, verified backup/recovery, and owner approval. The prior V4/target-architecture NestJS/Prisma direction below is retained as decision history; this 2026-12-23 backend decision supersedes it for the current phase.

Read-only Aiven verification on 2026-12-23 observed PostgreSQL 18.7, one existing `public` schema, no non-system tables, constraints or indexes, only the built-in `plpgsql` extension, and a database size of about 7.8 MiB. The service limit is 20 connections. The service IP filter currently includes `0.0.0.0/0` and `::/0`; the Aiven endpoint is publicly reachable, so network exposure needs a separate least-access decision before any production or sensitive data use. No connection credential or CA was available in the workspace, no least-privilege `socialone_app`/`socialone_migrator` roles exist, and no local staging PostgreSQL was available, so migration and integration tests remain blocked.

## Approved structure and migration mapping — 2026-12-22

The approved targets are [technical architecture](SOCIALONE_TARGET_ARCHITECTURE_APPROVED.md) and [application architecture](SOCIALONE_APPLICATION_ARCHITECTURE_APPROVED.md). Only frontend source and documentation are changed in this phase.

| Previous | Current or target | Status |
| --- | --- | --- |
| `frontend/src/pages` and programmatic Nuxt routes | `frontend/app/pages/[[locale]]`, `app/features/*/pages` | Nuxt file routes compose existing features; published business URLs and historical redirects remain data-driven |
| `frontend/src/App.vue` | `app/layouts/default.vue`, `app/components/layout/StorefrontShell.vue` | Shared shell and account navigation |
| `frontend/src/components`, `features`, `account` | `app/components`, `app/features` | Shared UI and feature components separated |
| `frontend/src/services` | `app/adapters/http`, `app/adapters/mock`, `app/features/*/services`, `app/services` | HTTP, local fixtures and domain helpers separated |
| `frontend/src/assets`, `locales`, `stores` | `app/assets`, `i18n/locales`, `app/stores` | Existing assets, translations and client state retained |
| `frontend/src/main.ts`, `entry-server.ts` | `frontend/legacy/` | Compatibility tooling only; Nuxt owns application runtime |
| FastAPI modules and SQLAlchemy/Alembic | Existing `backend/app`, `backend/migrations`, `backend/tests` | Current backend is retained. Map endpoint contracts, legacy tables, revisions, authorization and ledger invariants before proposing the 17-schema physical implementation |
| Celery and Redis | `backend/src/workers`, BullMQ and outbox/inbox | Deferred. Map task identities, retries and reconciliation before cutover |
| Existing REST types | `packages/contracts`, `packages/api-client` | Deferred shared OpenAPI generation; current frontend HTTP adapter preserves the existing contract |
| Existing infrastructure | `infrastructure/{docker,kubernetes,helm,argocd,monitoring,security,backup}` | Deferred. Map workloads, secrets, network policy, backup and rollback with owner approval |

Root pnpm workspace and shared packages remain a future coordinated migration. Do not introduce empty directories for deferred modules. Frontend rollback uses the prior commit and unchanged API contract. Future data cutover requires verified backup, isolated restore, ledger reconciliation and backward-compatible migrations before switching traffic.

## Target transition baseline — 2026-12-22

The active frontend is Nuxt 4, Vue 3 and TypeScript. Nuxt uses Vite, Tailwind CSS, the existing shadcn-vue/Reka components, Pinia, TanStack Query, VueUse, Motion for Vue, Nuxt Image and Nuxt i18n. VeeValidate and Zod validate utility input. The existing service worker and manifest retain the PWA update and offline behavior. Existing routes, assets and HTTP contracts remain in use under `/v4/`. The former Vite configuration is retained for compatibility checks and historical preview tooling.

The current backend remains FastAPI, SQLAlchemy and Alembic with PostgreSQL, Redis and Celery. `backend/app/api/v1/` contains the typed HTTP contracts, including strict order request models. The migration history currently includes revision files through `0032_social_catalog_rejected.py`. The original Python/SQLite application and its data remain separate. The 2026-12-23 decision explicitly keeps this stack for the current Aiven integration phase.

The previously approved future backend direction was a TypeScript modular monolith using Node.js LTS, NestJS, Fastify, Prisma and PostgreSQL. That decision is retained as historical direction only and is superseded for the current phase by the 2026-12-23 FastAPI/SQLAlchemy/Alembic decision above. Outbox/inbox, ledger, idempotency, constraints and reconciliation principles remain applicable independently of ORM/framework.

### Sequencing

1. **Now** — Nuxt frontend, strict types, existing REST adapter, SSR for public pages, client navigation for private workflows, local-only fixtures and browser tests. Set `NUXT_SOCIALONE_API_ORIGIN` to an authorized API origin for server-side public snapshots. Set `NUXT_SOCIALONE_PUBLIC_ORIGIN` to an approved HTTPS origin to enable canonical URLs. Without these values, SSR uses safe defaults and remains noindex.
2. **Backend preparation (historical plan, superseded for this phase)** — the prior proposal was to inventory endpoints and authorization before a future Nest/Prisma migration. Current work instead maps the current FastAPI/Alembic database and tests SQLAlchemy/Alembic changes against isolated PostgreSQL first.
3. **Worker migration** — introduce BullMQ with outbox/inbox deduplication, bounded retries, dead-letter handling, circuit breakers and reconciliation. Validate with isolated data and provider simulators before any cutover.
4. **Production platform** — introduce Linux containers, BuildKit, Kubernetes, Cilium, Gateway API with Envoy Gateway, cert-manager, CoreDNS, HPA/KEDA, Metrics Server and CSI as capacity warrants. PgBouncer and pg_trgm/full-text indexes need measured workloads and migration review. R2/S3 and CDN require an asset access and retention policy. Helm, Argo CD, GHCR and Renovate require separately authorized delivery configuration. GitHub-hosted tests remain subject to project policy.
5. **Operations** — add Prometheus, Grafana, Loki, Tempo, Alertmanager and exporters, plus pgBackRest/WAL/PITR, Velero and Restic off-site backups with isolated restore drills. Security design includes Argon2id, secure HttpOnly sessions, CSRF, RBAC, MFA/TOTP/WebAuthn, rate limiting, WAF/Turnstile and ASVS/API controls. Add Trivy, Gitleaks, Semgrep, ZAP, Syft, Cosign and Kyverno gates before release. Each requires its own operational validation.

### Migration and rollback

Keep the existing API and database as the source of truth until contract and reconciliation tests pass. Snapshot and verify backups before any future data migration. Rehearse schema mapping and financial balance reconciliation in isolation, then use a controlled read-only shadow comparison. Plan cutover with an explicit write freeze and verified idempotency. Roll back the application to the previous revision while retaining compatible schemas. If data has diverged, stop writes and reconcile before any restore. Never automatically restore a live database over new transactions. Frontend rollback in this phase is a local Git revert of the Nuxt transition; no data conversion is required.

Microservices, Kafka, RabbitMQ, GraphQL and service mesh are outside the selected architecture absent measured need. The 2026-12-22 frontend transition made no database changes; the later database execution gate is the one stated in the 2026-12-23 decision above.

## V4 candidate

NGINX บน loopback เป็นทางเข้าเดียวของ Compose โดยให้บริการ Vue และส่ง `/api` ไป FastAPI ใน private network เดียวกับ PostgreSQL และ Redis Celery Worker และ Beat ใช้ Redis เป็น broker และใช้ PostgreSQL เก็บข้อมูลคำสั่งซื้อกับบัญชี

## การแจ้งเตือน V4

ธุรกรรมคำสั่งซื้อ การเงิน คลังสินค้า และบัญชีบันทึกเหตุการณ์ลง `market_outbox` ใน PostgreSQL เดียวกัน Celery Beat ส่งงานผ่าน Redis ทุก 15 วินาที Worker สร้างเหตุการณ์จากบทความที่ถึงกำหนดและอ่าน outbox ด้วย `FOR UPDATE SKIP LOCKED` การสร้างรายการ In-App และการปิดเหตุการณ์อยู่ในธุรกรรมเดียวกัน โดยกำหนดให้ `(kind, reference)` และ `(user_id, event_id)` ไม่ซ้ำ เมื่อ Worker เริ่มใหม่ งานรอบถัดไปจะอ่านเหตุการณ์ที่ยังค้างจาก PostgreSQL

การแจ้งเตือนตามเกมหรือสินค้าใช้รายการติดตามและ Preferences ของผู้รับ การแจ้งเตือนโปรโมชั่นเปิดเมื่อผู้รับเลือกสมัครรับ การเตือนกิจกรรมและสกินเริ่มได้ในช่วง 24 ชั่วโมงก่อนเวลาเริ่มและหลังเวลาเผยแพร่ ส่วน inbox เก็บทั้งรายการอ่านแล้วและยังไม่อ่าน พร้อมโหลดประวัติตามลำดับเหตุการณ์

Admin Center → Notifications แสดงสถานะรอส่ง รอส่งใหม่ ส่งแล้ว ไม่มีผู้รับที่เข้าเงื่อนไข และล้มเหลว พร้อมจำนวนผู้รับและข้อผิดพลาดล่าสุด ผู้มีสิทธิ์ `support` เพิ่มรายการที่ล้มเหลวหลังครบ 5 ครั้งกลับเข้าคิว In-App ได้ การสั่งส่งใหม่ถูกบันทึกใน `audit_log`

Email, LINE, Discord และ Web Push ใช้สัญญา `ExternalAdapter` เดียวกันใน `backend/app/notifications.py` การเปิดช่องทางจริงต้องมีตัวเชื่อมต่อที่กำหนดค่า ปลายทางที่ยืนยันแล้ว ความยินยอมรายช่องทาง และการอนุญาตเปิดใช้งานช่องทางนั้น Worker ในรุ่นนี้ส่งเฉพาะ In-App

FastAPI ให้บริการ route `/api/v1` พร้อม OpenAPI และใช้ SQLAlchemy ต่อ PostgreSQL ระหว่างย้ายทีละหน้า `/legacy/` เรียก backend เดียวกับ Vue ผ่าน compatibility routes ซึ่งใช้กฎราคา สิทธิ์ และธุรกรรมเดิม ระบบ Python/SQLite เดิมยังแยกอยู่ที่พอร์ต 8000 ดู [ADR](docs/decisions/0001-incremental-v4.md) และ [ผลการทดสอบ V4](V4_EXECUTION_REPORT.md)

## ระบบต้นทาง

Browser → stdlib HTTP server บน 127.0.0.1 → route/role/CSRF → services ใน `socialone.py` → SQLite

`web/app.js` รักษา shell เดิม `web/portal.js` เพิ่มหน้าฟังก์ชัน `server.py` แยก Mock Provider ออกจาก 24Social Read-Only HTTP adapter



## Provider เพิ่มเติม

term24.py จัดการ read-only transport และ parser. game_topup.py จัดการ catalog, checkout, accounting และ polling. web/games.js ใช้ login, theme, api และ layout เดิม.

## Complete 24TERM

term24.py แยก v1 JSON, v2 form compatibility และ Legacy catalog parser. ใช้ transport อ่านที่ล็อก host และปิด write, TLS, shared request budget และ circuit breaker. game_topup.py จัดการ catalog หลัก v1, draft/image review, pricing floor, snapshot และ reconciliation. SQLite คง cache catalog/balance และคิวติดตาม order ที่ Owner อนุญาต. Scheduler ทำงานแยกจากการ poll สถานะและปิดเป็นค่าเริ่มต้น. หน้า Customer และ Admin อยู่บน shell และ RBAC เดิม; ผู้มีสิทธิ์ Catalog จัดหมวดหมู่, Finance ตั้งราคา, Owner ตรวจสิทธิ์ภาพและอนุมัติวงเงิน. สัญญา purchase ทั้งสองแบบทดสอบแยกจาก network. [Lifecycle](24TERM_ORDER_LIFECYCLE.md)
