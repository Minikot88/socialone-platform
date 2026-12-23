# SOCIALONE --- APPROVED TARGET ARCHITECTURE

-   Decision: APPROVED by project owner, 2026-12-22
-   Status: Target approved; implementation and production acceptance not verified.
-   Project: `/Users/alongkot/git/socialone-platform` / `main`
-   Governing master: `SOCIALONE_MASTER_V4.md` (do not create Master V5).
-   New implementation status: NOT_STARTED; current HEAD is the local foundation baseline.
-   Reference: https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/

## 1. Architecture decision

Full-stack TypeScript Monorepo + Modular Monolith + Event-driven Background Workers + Kubernetes. Security by Design, Privacy by Design, Scalability, High Availability, Financial Integrity, Fault Tolerance, Observability, Disaster Recovery, Simple, Practical, Maintainable.

Use feature-based frontend components, backend modules/controllers/services/repositories where useful, REST/JSON and OpenAPI contracts, relational database, provider adapters, GitOps and hybrid rendering. Keep business logic in NestJS; Nuxt server routes must not duplicate it. Do not retain Python solely because it exists. Avoid Microservices, Kafka, RabbitMQ, GraphQL, MongoDB and Service Mesh unless justified by evidence. Approved technologies include optional capabilities; approval is not a requirement to install everything immediately.

## 2. Complete technology inventory (14 domains)

### 2.1 Frontend Development

  Technology / Pattern   Responsibility
  ---------------------- ------------------------------------------------
  Nuxt 4                 Application framework; hybrid SSR/SSG/CSR, SEO
  Vue 3                  Component-based UI
  TypeScript             Static type checking
  Vite                   Development and build tooling
  Tailwind CSS           Responsive styling
  shadcn-vue             Reusable UI components
  Pinia                  Client state
  TanStack Query         Server state, cache, refetch
  Vue Router             Routing through Nuxt
  Zod                    Schema validation
  VeeValidate            Form management
  VueUse                 Reusable composables
  Motion for Vue         Animation and reduced-motion support
  Nuxt Image             Image optimization
  Nuxt i18n              Internationalization
  PWA                    Installable web application

### 2.2 Backend Development

  Technology / Pattern   Responsibility
  ---------------------- -------------------------------------
  NestJS                 Modular backend and business logic
  Node.js LTS            Runtime
  TypeScript             Backend language
  Fastify                HTTP adapter
  Prisma ORM             Type-safe database access
  Prisma Migrate         Versioned schema migrations
  Zod                    Request/response validation
  Passport.js            Authentication strategies
  OpenAPI / Swagger      API specification and documentation
  Pino                   Structured logging
  Socket.IO              Optional real-time updates

### 2.3 Database & Search

  Technology / Pattern          Responsibility
  ----------------------------- -------------------------------------------------
  PostgreSQL                    Authoritative relational database
  PgBouncer                     Connection pooling; verify Prisma compatibility
  PostgreSQL Full-text Search   Catalog search
  pg_trgm                       Fuzzy search
  JSONB                         Flexible provider metadata
  Database Indexing             Query performance
  Database Constraints          Data invariants
  ACID Transactions             Atomic and consistent changes

### 2.4 Cache & Background Processing

  ---------------------------------------------------------------------------------------------------
  Technology / Pattern                Responsibility
  ----------------------------------- ---------------------------------------------------------------
  Redis                               Cache and queue broker; isolate eviction-sensitive queue data

  BullMQ                              Durable job processing with configured Redis persistence

  BullMQ Workers                      Asynchronous fulfillment and reconciliation

  BullMQ Job Schedulers               Recurring synchronization jobs

  Bull Board                          Restricted queue dashboard

  Retry Policy                        Bounded retries for safe operations

  Exponential Backoff                 Retry delays with jitter

  Dead Letter Queue                   Explicit failed-job quarantine and controlled replay

  Redis Rate Limiting                 Distributed throttling

  KEDA                                Queue-driven worker scaling
  ---------------------------------------------------------------------------------------------------

### 2.5 Object Storage & CDN

  ----------------------------------------------------------------------------------------------------------------------------
  Technology / Pattern                Responsibility
  ----------------------------------- ----------------------------------------------------------------------------------------
  Cloudflare R2                       Object storage

  S3-compatible API                   Storage integration

  Cloudflare CDN                      Cache and content delivery

  Presigned URLs                      Time-limited authorized file access

  WebP / AVIF                         Optimized image formats

  Object Versioning                   Recovery of prior versions where supported; otherwise separate backup/version strategy
  ----------------------------------------------------------------------------------------------------------------------------

### 2.6 Security & Compliance

  -----------------------------------------------------------------------------------------------------------
  Technology / Pattern                Responsibility
  ----------------------------------- -----------------------------------------------------------------------
  Argon2id                            Password hashing

  Secure Session / JWT                Authentication; select session strategy and token lifecycle

  HttpOnly Secure Cookies             Protect credentials from direct JavaScript access; configure SameSite

  RBAC                                Role-based access

  NestJS Guards                       Server-side authorization including resource ownership

  TOTP                                MFA

  WebAuthn / Passkeys                 Public-key authentication

  Helmet                              Security headers; configure CSP

  CSRF Protection                     Protect cookie-authenticated state-changing requests

  CORS Policy                         Explicit allowed origins; not an authorization mechanism

  Rate Limiting                       Abuse prevention

  Cloudflare WAF                      Edge request filtering

  Cloudflare Turnstile                Bot mitigation

  DDoS Protection                     Traffic attack mitigation

  TLS                                 Encrypted transport including sensitive internal connections

  Kubernetes Secrets                  Workload secrets; encryption at rest and least privilege

  External Secrets Operator           Optional external secret manager integration

  OWASP ASVS                          Application security verification standard

  OWASP API Security                  API security risk and verification guidance
  -----------------------------------------------------------------------------------------------------------

### 2.7 Transaction & Financial Reliability

  ---------------------------------------------------------------------------------------------------------------
  Technology / Pattern                Responsibility
  ----------------------------------- ---------------------------------------------------------------------------
  Double-entry Ledger                 Balanced immutable accounting entries

  ACID Transactions                   Atomic financial updates

  Idempotency Keys                    Prevent duplicate logical operations; unique scope and payload validation

  Transactional Outbox                Persist event and business change in the same transaction

  Inbox / Deduplication               Handle at-least-once event delivery safely

  State Machine                       Enforce allowed order transitions

  Database Constraints                Enforce financial invariants

  Row-level Locking                   Control concurrent balance updates

  Decimal / Integer Minor Units       Exact monetary arithmetic

  Circuit Breaker                     Isolate failing providers

  Reconciliation                      Compare internal and provider records

  Append-only Audit Trail             Tamper-resistant history with restricted access
  ---------------------------------------------------------------------------------------------------------------

### 2.8 External API Integration

  ----------------------------------------------------------------------------------------
  Technology / Pattern                Responsibility
  ----------------------------------- ----------------------------------------------------
  REST API / JSON                     Standard interface

  OpenAPI                             Versioned API contract

  OpenAPI Client Generation           Type-safe clients

  Provider Adapter Pattern            Isolate vendor-specific behavior

  Native Fetch / Undici               HTTP transport

  Webhook                             Receive provider events

  Webhook Signature Verification      Authenticate callbacks; replay protection

  Timeout Management                  Bound external calls

  Retry Policy                        Retry only when safe; reconcile ambiguous outcomes

  Provider Rate Limiting              Respect provider quotas

  Contract Testing                    Verify integration compatibility
  ----------------------------------------------------------------------------------------

### 2.9 Infrastructure & Kubernetes

  ----------------------------------------------------------------------------------------------
  Technology / Pattern                Responsibility
  ----------------------------------- ----------------------------------------------------------
  Linux                               Server OS

  Kubernetes                          Workload orchestration

  K3s / Managed Kubernetes            Choose distribution according to operations and capacity

  Docker / OCI                        Container images

  BuildKit                            Image build

  Docker Compose                      Local development

  containerd                          Container runtime

  Cilium                              CNI and network security

  Gateway API                         Traffic routing configuration

  Envoy Gateway                       Gateway and load balancing

  CoreDNS                             Cluster DNS

  cert-manager                        TLS certificate automation

  ExternalDNS                         Optional DNS automation

  CSI Driver                          Persistent storage integration

  HPA                                 Application autoscaling

  KEDA                                Event and queue autoscaling

  Metrics Server                      Resource metrics

  Pod Disruption Budget               Limit voluntary disruptions

  Network Policies                    Workload network isolation
  ----------------------------------------------------------------------------------------------

### 2.10 DevOps & CI/CD

  Technology / Pattern        Responsibility
  --------------------------- ------------------------------------------
  Git                         Version control
  GitHub                      Repository
  GitHub Actions              Automated build and test
  GitHub Container Registry   OCI registry
  Helm                        Kubernetes packaging
  Argo CD                     GitOps delivery
  Renovate                    Dependency updates
  pnpm                        Package management
  pnpm Workspaces             Monorepo management
  Ansible                     Optional server configuration automation

### 2.11 Monitoring & Observability

  Technology / Pattern      Responsibility
  ------------------------- ------------------------------
  OpenTelemetry             Telemetry instrumentation
  OpenTelemetry Collector   Collect and route telemetry
  Prometheus                Metrics
  Grafana                   Dashboards
  Loki                      Centralized logs
  Tempo                     Distributed traces
  Alertmanager              Alert routing
  Sentry                    Optional error tracking
  Pino                      Structured application logs
  Node Exporter             Host metrics
  kube-state-metrics        Kubernetes object metrics
  Blackbox Exporter         Endpoint availability probes

### 2.12 Backup & Disaster Recovery

  Technology / Pattern           Responsibility
  ------------------------------ ---------------------------------------------------
  pgBackRest                     PostgreSQL backup and restore
  WAL Archiving                  Continuous transaction log backup
  PITR                           Point-in-time recovery
  Velero                         Kubernetes resources and supported volume backups
  Restic                         File-level backups
  S3-compatible Backup Storage   Independent off-site backups
  Object Versioning              Prior file recovery where supported
  Automated Restore Testing      Verify recovery in isolation
  RPO                            Maximum acceptable data loss window
  RTO                            Maximum acceptable recovery duration

### 2.13 Testing & Code Quality

  Technology / Pattern     Responsibility
  ------------------------ ------------------------------------------------------
  Vitest                   Frontend and backend unit tests; verify NestJS setup
  Vue Test Utils           Component tests
  Supertest                HTTP API integration tests
  Testcontainers           Isolated real infrastructure tests
  Playwright               Cross-browser E2E
  MSW                      API mocking
  Pact                     Optional consumer contract tests
  k6                       Load and performance tests
  axe-core                 Accessibility checks
  Lighthouse               Web performance and SEO audit
  ESLint                   Linting
  Prettier                 Formatting
  TypeScript Strict Mode   Strict static type checks

### 2.14 DevSecOps

  Technology / Pattern     Responsibility
  ------------------------ -----------------------------------------------------
  Trivy                    Dependency and container vulnerability scanning
  Gitleaks                 Secret detection
  Semgrep                  Static security analysis
  OWASP ZAP                Dynamic security testing in authorized environments
  Syft                     Software bill of materials
  Cosign                   Container signing and verification
  Kyverno                  Kubernetes policy enforcement
  Pod Security Standards   Pod security baseline/restricted policies

## 3. Architecture flow

``` mermaid
flowchart TD
  C[Browser / Mobile / PWA] --> CF[Cloudflare CDN / WAF]
  CF --> GW[Envoy Gateway / Gateway API]
  subgraph K8S[Kubernetes]
    GW --> FE[Nuxt 4 / Vue 3]
    GW --> API[NestJS / Fastify]
    FE --> API
    RELAY[Outbox relay] --> Q[Redis / BullMQ]
    Q --> W[BullMQ Workers]
    HPA[HPA] -. scales .-> FE
    HPA -. scales .-> API
    KEDA[KEDA] -. scales .-> W
  end
  API --> DB[(PostgreSQL / PgBouncer)]
  API --> CACHE[(Redis Cache)]
  DB --> RELAY
  W --> DB
  W --> P[External Provider Adapters]
  P --> GW
  API --> S3[Cloudflare R2]
  FE --> S3
```

Provider callback arrow denotes authenticated webhook traffic routed to the API. PostgreSQL and Redis are logical services; their physical placement is decided by capacity and HA design. Telemetry covers all workloads; backups use independent storage.

## 4. Transaction workflow and mandatory invariants

1.  Customer submits order with idempotency key. Backend authenticates, authorizes, validates input and obtains authoritative price and balance; never trust client totals.
2.  In one PostgreSQL transaction, validate available funds, create order, balanced ledger entries and outbox event. Enforce uniqueness and concurrency controls.
3.  Return accepted/pending status only after commit. Outbox relay publishes to BullMQ; handle duplicate delivery with durable deduplication.
4.  Worker invokes provider adapter with bounded timeout, rate limit and stable request reference. Never blindly retry an ambiguous financial/provider operation. Reconcile first or use verified provider idempotency.
5.  Verify webhook signature and replay protection; validate state transitions; reconcile provider result and settle/refund with compensating ledger entries where required.
6.  Customer receives status through authorized polling or optional real-time channel. Audit all transitions without logging secrets or unnecessary personal data.

Required: no duplicate debit or fulfillment, no unauthorized balance changes, no lost committed order, balanced ledger, controlled replay, explicit pending/unknown states, and reconciliation of ambiguous outcomes. Queue delivery is at-least-once, not a guarantee of exactly-once external execution.

## 5. Security acceptance

-   Mandatory admin MFA, least privilege, server-side RBAC and object-level authorization; test cross-account access and privilege escalation.
-   Secure session lifecycle, revocation, password reset, CSRF, CSP, input validation, upload size/type checks and malware controls as appropriate.
-   Private database/Redis endpoints, default-deny network policy where feasible, restricted service accounts, non-root containers, secret rotation and encryption at rest/in transit.
-   No provider keys, payment secrets or real credentials in frontend, Git, logs or test artifacts. Minimize personal data and define retention/deletion rules.
-   Verify OWASP ASVS and API security requirements, dependency/image scans, SBOM, signed images and admission policies. Zero unresolved critical vulnerabilities before release; document high-risk findings and remediation decisions.
-   Test only authorized environments; no live financial or provider mutations during development/QA without explicit approval.

## 6. Scalability, HA and performance acceptance

Development: Docker Compose. Staging: Kubernetes. Production target: multi-node Kubernetes with independent failure domains, redundant gateway, health probes, resource requests/limits, topology spread, graceful shutdown and tested rollout/rollback. For self-managed HA, consider three control-plane nodes and at least two worker nodes; actual sizing requires capacity evidence. Managed Kubernetes is an alternative. A single node is not server-level HA.

Start with at least two production replicas for frontend/API/workers when HA is required; use HPA for applications and KEDA for queue workers. Bound maximum replicas by database connections, resource capacity and provider quotas. Use PostgreSQL primary/standby with tested failover where HA is required; Redis HA/persistence for queues and separate cache eviction policies. Prefer dedicated or managed data services initially; validate backup and failover. Do not assume autoscaling creates physical capacity.

  Proposed acceptance target            Value
  ------------------------------------- -------------------------------
  Availability                          \>=99.9%
  Internal API p95 / p99                \<=200 ms / \<=500 ms
  Server error rate at agreed load      \<=0.1%
  LCP / INP / CLS                       \<=2.5 s / \<=200 ms / \<=0.1
  Duplicate financial transactions      0
  Lost committed orders                 0
  Unresolved critical vulnerabilities   0
  RPO / RTO                             \<=5 min / \<=30 min

These are proposed targets, not measured results. Define workload mix, dataset, environment, cache state, duration and percentile measurement before testing. Separate provider completion latency from internal API acceptance latency.

k6 test ladder: smoke 10 VUs; baseline 100; normal 500; high 1,000; peak 5,000; stress 10,000+ only in a suitably provisioned authorized environment; spike test; 24-hour soak. VUs are not RPS or a guarantee of real concurrent customer capacity. Report achieved throughput, latency, errors, saturation, queue lag, DB connections and resource cost. Use mocked providers for load tests unless explicitly authorized otherwise.

## 7. Delivery and recovery

GitHub Actions builds/tests/scans images, produces SBOM and signatures, pushes approved images to GHCR; Helm declares desired state; Argo CD reconciles approved environments. Use immutable image references, reviewed changes and rollback strategy. Database migrations must be backward-compatible where possible and tested with backup/restore. Never assume application rollback reverses a schema migration.

Use pgBackRest + WAL/PITR for database, Velero for supported Kubernetes resources/volumes, Restic for file backups, independent off-site storage with restricted credentials. Test restoration, integrity and actual RPO/RTO; object versioning is not a substitute for backup. Monitor backup freshness and recovery failures.

## 8. Implementation roadmap and current authorization

  ----------------------------------------------------------------------------------------------------------------------------------------------
  Phase                               Scope
  ----------------------------------- ----------------------------------------------------------------------------------------------------------
  0                                   Inspect repository, dependency compatibility, ADR, baseline, migration and rollback plan

  1                                   Real Nuxt/Vue frontend, shared contracts, then separately authorized NestJS/PostgreSQL/Redis/BullMQ work

  2                                   Security, ledger/outbox, provider adapters and integration acceptance

  3                                   Kubernetes, gateway, Helm, CI/CD and staging

  4                                   Monitoring, backup and disaster recovery

  5                                   Capacity testing, autoscaling, HA, advanced DevSecOps and production acceptance
  ----------------------------------------------------------------------------------------------------------------------------------------------

Current authorized execution remains **Frontend only** plus architecture documentation. Do not modify backend, database, provider API or infrastructure until explicitly authorized. No push or deploy. Work directly on main, no new branch/worktree/project; preserve existing changes and avoid destructive Git commands. Reuse working code, do not create another mockup or preview application. Architecture approval is not production deployment approval.

## 9. Frontend acceptance and handoff

-   Preserve V49 functional scope: 110 canonical screens (77 user, 33 admin), single owner, no reseller. Use V49 source, screen/action inventories and preferred visual references; locate missing files and report them.
-   Real Nuxt application with components, routes, state, service contracts and explicit local mock adapters; normal API integration remains separate. No screenshot/iframe substitute. Keep approved logo and signature background; premium gaming/fantasy visual style, slim controls, navy/blue with selective orange #FF7B2C.
-   Verify all actions, forms, modals, CRUD, navigation, state persistence, animation, reduced motion, accessibility and visual parity. Test 110 screens × 17 viewport sizes × 2 themes × 3 engines = 11,220 layout cases (320, 360, 390, 430, 640, 641, 768, 820, 844, 960, 961, 1024, 1180, 1181, 1440, 1920, 2560 px). Layout pass is not functional or visual acceptance.
-   Baseline reported at 346721d: 1,141 Vitest tests, 18 browser workflows, 2,958 layout checks across 29 route variants; PARTIAL, not complete 110-screen parity. Reverify against current source.

## 10. Instructions to Codex / Developer

Read this document and AGENTS.md; inspect current HEAD and worktree. Record this owner-approved target in existing SOCIALONE_MASTER_V4.md, ARCHITECTURE.md, ROADMAP.md, TASK_REGISTER.md and PROJECT_STATUS.md while preserving canonical IDs and history. No Master V5. Validate stable/LTS dependency versions and compatibility before implementation. Optional tools (Socket.IO, Sentry, Pact, ExternalDNS, external secrets, Ansible, etc.) are enabled only with demonstrated need; use Zod, Vitest and BullMQ Job Schedulers as defaults instead of duplicate validation/test/scheduler stacks. Document any necessary exception and obtain approval for material architectural changes.

Implement actual frontend source within the authorized scope; do not stop at planning or tests alone. At completion report actual changes, before/after evidence, tests, screen/action coverage, security findings, unresolved tasks and reasons, commit SHA, local URL, acceptance PASS/PARTIAL/FAIL and next steps. Never claim PASS without evidence. Verify backend/database/infrastructure unchanged and no push/deploy.

## 11. Decision record

Owner approval covers all fourteen technical domains and the architecture patterns above. Exact dependency versions, server sizing, managed-service choices and production rollout remain subject to compatibility, budget, capacity and operational verification. This file is a standalone approved-target specification for incorporation into the existing master; it does not itself modify the repository or certify implementation.
