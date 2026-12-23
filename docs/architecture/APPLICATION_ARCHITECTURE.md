# SocialOne — Approved Application Architecture

**Decision: APPROVED | 2026-12-22**

Canonical application structure for `/Users/alongkot/git/socialone-platform`, branch `main`. Companion to `TARGET_ARCHITECTURE.md` and the root `SOCIALONE_MASTER_V4.md`. Do not create Master V5. Principle: Simple, Practical, Maintainable.

## 1. Overall structure

```text
socialone-platform/
├── frontend/
├── backend/
├── packages/
│   ├── contracts/
│   ├── api-client/
│   ├── shared/
│   └── config/
├── infrastructure/
│   ├── docker/
│   ├── kubernetes/
│   ├── helm/
│   ├── argocd/
│   ├── monitoring/
│   ├── security/
│   └── backup/
├── tests/
│   ├── e2e/
│   ├── integration/
│   ├── contract/
│   ├── performance/
│   └── security/
├── scripts/
├── docs/
├── reports/
├── .github/workflows/
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── tsconfig.base.json
├── compose.yaml
├── .env.example
├── AGENTS.md
├── ARCHITECTURE.md
├── SOCIALONE_MASTER_V4.md
├── docs/architecture/TARGET_ARCHITECTURE.md
└── docs/architecture/APPLICATION_ARCHITECTURE.md
```

## 2. Frontend — Nuxt 4 + Vue 3 + TypeScript

Feature-based architecture. Pages compose features; shared UI components remain reusable. Pinia owns client state; TanStack Query owns server state. Nuxt routing and hybrid SSR/SSG/CSR are selected per route.

```text
frontend/
├── app/
│   ├── app.vue
│   ├── error.vue
│   ├── app.config.ts
│   ├── pages/
│   │   ├── index.vue
│   │   ├── search.vue
│   │   ├── games/
│   │   ├── social/
│   │   ├── game-accounts/
│   │   ├── gaming-gear/
│   │   ├── memberships/
│   │   ├── mobile-topup/
│   │   ├── prepaid-cards/
│   │   ├── activities/
│   │   ├── auth/
│   │   ├── account/
│   │   ├── wallet/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── support/
│   │   └── admin/
│   ├── layouts/
│   │   ├── default.vue
│   │   ├── auth.vue
│   │   ├── account.vue
│   │   ├── admin.vue
│   │   └── checkout.vue
│   ├── features/
│   │   ├── auth/
│   │   ├── catalog/
│   │   ├── game-topup/
│   │   ├── social-services/
│   │   ├── game-accounts/
│   │   ├── gaming-gear/
│   │   ├── memberships/
│   │   ├── mobile-topup/
│   │   ├── prepaid-cards/
│   │   ├── activities/
│   │   ├── customer/
│   │   ├── favorites/
│   │   ├── wallet/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── notifications/
│   │   ├── support/
│   │   └── admin/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── navigation/
│   │   ├── forms/
│   │   ├── feedback/
│   │   └── shared/
│   ├── composables/
│   ├── stores/
│   ├── middleware/
│   ├── plugins/
│   ├── services/
│   ├── adapters/
│   │   ├── http/
│   │   └── mock/
│   ├── types/
│   ├── utils/
│   └── assets/
│       ├── css/
│       ├── images/
│       ├── icons/
│       └── tokens/
├── server/
│   ├── api/
│   └── utils/
├── shared/
├── public/
│   ├── images/
│   ├── logos/
│   ├── icons/
│   └── favicon.ico
├── i18n/locales/
│   ├── th.json
│   └── en.json
├── tests/
│   ├── unit/
│   ├── components/
│   └── integration/
├── nuxt.config.ts
├── vitest.config.ts
├── eslint.config.mjs
├── tsconfig.json
├── package.json
└── Dockerfile
```

### Responsibilities

- `pages`: routing and page composition; `layouts`: storefront, account, admin and checkout shells.
- `features`: feature-specific UI, interaction and data access; `components`: shared UI, forms, navigation and feedback.
- `composables`: reusable logic; `stores`: client state; `middleware`: navigation guards; `plugins`: library integration.
- `services` and `adapters`: API access and isolated mock data source; `types` and `utils`: frontend-specific types and utilities.
- `assets`, `public`, `i18n`: design tokens, images, static assets and translations.
- `server`: Nuxt server utilities or BFF where necessary, never duplicate financial or business logic from NestJS.
- Frontend route guards are not a substitute for backend authorization. Never persist secrets or real credentials in browser storage.

### Feature example

```text
features/game-topup/
├── components/
│   ├── GameCard.vue
│   ├── GameCatalog.vue
│   ├── GameSearch.vue
│   ├── PackageSelector.vue
│   ├── PlayerIdForm.vue
│   ├── MultiUidDialog.vue
│   └── OrderSummary.vue
├── composables/
│   ├── useGameCatalog.ts
│   ├── useGamePackages.ts
│   └── useGameCheckout.ts
├── services/game-topup.service.ts
├── schemas/game-topup.schema.ts
├── stores/game-topup.store.ts
├── types/game-topup.types.ts
└── index.ts
```

Create only files with real responsibilities. Theme and cart UI use Pinia; modal state uses local Vue state; forms use VeeValidate; API catalog, orders, wallet and notifications use TanStack Query; URL filters use Nuxt routing; validation uses Zod. Backend remains authoritative for prices, balances and orders.

## 3. Backend — NestJS + Fastify + TypeScript + Prisma

Modular Monolith with dedicated API and Worker entry points. Ordinary modules use controller/service/repository/schema; complex financial modules may separate presentation, application, domain and infrastructure. Avoid unnecessary DDD abstractions.

```text
backend/
├── src/
│   ├── main.ts
│   ├── worker.ts
│   ├── app.module.ts
│   ├── worker.module.ts
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── access-control/
│   │   ├── catalog/
│   │   ├── pricing/
│   │   ├── game-topup/
│   │   ├── social-services/
│   │   ├── game-accounts/
│   │   ├── gaming-gear/
│   │   ├── memberships/
│   │   ├── mobile-topup/
│   │   ├── prepaid-cards/
│   │   ├── activities/
│   │   ├── favorites/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── wallet/
│   │   ├── ledger/
│   │   ├── refunds/
│   │   ├── receipts/
│   │   ├── providers/
│   │   ├── notifications/
│   │   ├── support/
│   │   ├── admin/
│   │   ├── reports/
│   │   ├── audit/
│   │   └── reconciliation/
│   ├── infrastructure/
│   │   ├── database/
│   │   ├── redis/
│   │   ├── queue/
│   │   ├── storage/
│   │   ├── http/
│   │   ├── mail/
│   │   ├── logging/
│   │   └── telemetry/
│   ├── workers/
│   │   ├── order-processing/
│   │   ├── provider-sync/
│   │   ├── status-sync/
│   │   ├── notifications/
│   │   ├── reconciliation/
│   │   └── outbox/
│   ├── common/
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── filters/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   ├── exceptions/
│   │   ├── constants/
│   │   └── utils/
│   ├── config/
│   │   ├── app.config.ts
│   │   ├── database.config.ts
│   │   ├── redis.config.ts
│   │   ├── security.config.ts
│   │   └── environment.schema.ts
│   └── health/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── contract/
│   └── e2e/
├── nest-cli.json
├── prisma.config.ts
├── vitest.config.ts
├── eslint.config.mjs
├── tsconfig.json
├── package.json
└── Dockerfile
```

### Module responsibilities

| Module | Responsibility |
|---|---|
| auth | Registration, login, MFA, sessions |
| users | Customer account data |
| access-control | Roles, permissions, authorization |
| catalog | Product and service catalog |
| pricing | Cost, pricing rules and authoritative quotes |
| game-topup | Game recharge |
| social-services | Social media services |
| game-accounts | Game account listings |
| gaming-gear | Gaming equipment and affiliate listings |
| memberships | Digital memberships |
| mobile-topup | Mobile recharge |
| prepaid-cards | Prepaid cards |
| activities | News, activities and promotions |
| favorites | Saved products |
| cart | Shopping cart |
| checkout | Validate and create orders |
| orders | Order lifecycle |
| payments | Payment verification |
| wallet | Wallet operations |
| ledger | Financial journal entries |
| refunds | Refunds and reversals |
| receipts | Transaction receipts |
| providers | External provider integration |
| notifications | Notifications |
| support | Support tickets |
| admin | Administrative operations |
| reports | Reporting |
| audit | Audit history |
| reconciliation | Verify transactions and provider outcomes |

### Ordinary module example

```text
modules/catalog/
├── catalog.module.ts
├── catalog.controller.ts
├── catalog.service.ts
├── catalog.repository.ts
├── catalog.schema.ts
└── catalog.service.spec.ts
```

### Complex module example

```text
modules/orders/
├── orders.module.ts
├── presentation/
│   ├── orders.controller.ts
│   └── schemas/
├── application/
│   ├── orders.service.ts
│   └── use-cases/
│       ├── create-order.use-case.ts
│       ├── cancel-order.use-case.ts
│       └── complete-order.use-case.ts
├── domain/
│   ├── entities/
│   ├── value-objects/
│   ├── policies/
│   ├── events/
│   └── order-state-machine.ts
├── infrastructure/
│   ├── orders.repository.ts
│   └── orders.mapper.ts
└── tests/
```

## 4. Provider integration

```text
backend/src/modules/providers/
├── providers.module.ts
├── providers.service.ts
├── provider-registry.ts
├── contracts/
│   ├── provider.interface.ts
│   ├── provider-order.types.ts
│   └── provider-capabilities.ts
├── adapters/
│   ├── term24/
│   ├── social24/
│   └── mock/
├── policies/
│   ├── provider-routing.policy.ts
│   ├── retry.policy.ts
│   └── rate-limit.policy.ts
├── webhooks/
├── synchronization/
└── tests/
```

Provider registry selects an adapter through a common contract. Enforce timeouts, rate limits, webhook verification, safe retries and reconciliation. Do not bind order logic to a specific provider.

## 5. Shared packages

```text
packages/
├── contracts/src/
│   ├── auth/
│   ├── users/
│   ├── catalog/
│   ├── orders/
│   ├── payments/
│   ├── wallet/
│   ├── common/
│   └── index.ts
├── api-client/src/
│   ├── generated/
│   ├── client.ts
│   └── index.ts
├── shared/src/
│   ├── types/
│   ├── constants/
│   ├── enums/
│   └── utils/
└── config/
    ├── eslint/
    └── typescript/
```

Contracts contain public Zod schemas and API types; API client is generated from OpenAPI; shared contains safe utilities; config contains common tooling configuration. Never expose Prisma models, secrets, credentials or private business logic to frontend packages.

## 6. Architecture flows

```mermaid
flowchart TD
  A[Nuxt Pages and Layouts] --> B[Feature Components and Composables]
  B --> C[Pinia and TanStack Query]
  C --> D[API Client and HTTP Adapter]
  D --> E[NestJS Controllers and Guards]
  E --> F[Application Services and Domain Rules]
  F --> G[Repositories and Provider Adapters]
  G --> H[(PostgreSQL)]
  G --> I[(Redis and BullMQ)]
  I --> J[Dedicated Workers]
  J --> K[External Provider APIs]
```

```mermaid
flowchart TD
  A[Checkout: validate customer and price] --> B[Order service: idempotency]
  B --> C[Atomic PostgreSQL transaction: order, ledger, outbox]
  C --> D[Outbox processor]
  D --> E[BullMQ worker]
  E --> F[Provider adapter]
  F --> G[Reconciliation and status update]
  G --> H[Settlement or refund]
```

## 7. Financial architecture

Mandatory: double-entry ledger, ACID transactions, idempotency keys, transactional outbox, inbox/deduplication, state machine, database constraints, row-level locking, decimal or integer minor units, circuit breaker, reconciliation, append-only audit trail. All balance mutations must pass through the ledger. Never blindly retry a provider transaction with an unknown outcome. Enforce server-side price and permission validation.

## 8. Kubernetes workloads

| Workload | Responsibility | Scaling |
|---|---|---|
| socialone-frontend | Nuxt application | HPA |
| socialone-api | NestJS REST API | HPA |
| socialone-order-worker | Order processing | KEDA |
| socialone-sync-worker | Provider/catalog sync | KEDA |
| socialone-notification-worker | Notifications | KEDA |
| socialone-outbox-worker | Durable event publishing | Backlog-based |
| socialone-migration | Prisma migration | Kubernetes Job |

API and workers may share an image with separate entry points and queue responsibilities. No unnecessary microservices.

## 9. Mandatory architecture rules

| ID | Rule |
|---|---|
| ARCH-01 | Frontend must not access the database directly. |
| ARCH-02 | Frontend must not call provider APIs directly. |
| ARCH-03 | Controllers must not contain business logic belonging to services. |
| ARCH-04 | Modules communicate through public service contracts. |
| ARCH-05 | No circular dependencies. |
| ARCH-06 | Financial operations must pass through the ledger. |
| ARCH-07 | External transactions require idempotency and reconciliation. |
| ARCH-08 | API contracts require schema validation. |
| ARCH-09 | Mock adapters must not be accidentally enabled in production. |
| ARCH-10 | No secrets in source code or frontend bundles. |
| ARCH-11 | Application pods must not rely on local disk for durable data. |
| ARCH-12 | API and workers must scale independently. |
| ARCH-13 | Critical modules require automated tests. |
| ARCH-14 | Critical transactions must be auditable. |
| ARCH-15 | Use the simplest structure that satisfies requirements. |

## 10. Implementation and migration

- Work directly on main in the existing project; no new project, branch or worktree. Inspect actual Git state and preserve existing user changes.
- Read the approved target architecture and existing AGENTS.md. Check stable/LTS dependency compatibility, map existing files to the target structure, reuse suitable code, refactor imports and routing, and verify builds.
- Do not create empty folders, placeholder components or dummy modules as evidence of completion.
- Preserve canonical IDs, features, existing data and history. Prepare migration and rollback before replacing legacy code.
- Current execution scope: frontend only. Backend, database, provider API and infrastructure structures are approved targets, not authorization to modify those systems in this round.
- Implement real Nuxt frontend components, routes, state and interactions; mock adapters are test data sources only. No new preview application or iframe/screenshot substitution.
- Reference: https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/ ; use V49 handoff source and all approved visual assets. Preserve 110 screens (77 user, 33 admin), all actions, forms, modals, validation and workflows. Single-owner marketplace, no reseller expansion.
- Preserve approved visual direction: premium gaming/fantasy, rich visual composition with slim UI, blue/navy primary, orange accents, approved logo and signature background, light/dark and responsive.
- No real provider orders, payments, push or deployment in the current round.

## 11. Documentation

Update SOCIALONE_MASTER_V4.md, ARCHITECTURE.md, ROADMAP.md, TASK_REGISTER.md, PROJECT_STATUS.md and AGENTS.md consistently. Distinguish approved target from implemented architecture. No Master V5. Record migration mapping, deferred tasks and rollback strategy.

## 12. Acceptance

Verify architecture compliance, dependency compatibility, build, TypeScript, lint, unit/component/integration tests, Playwright E2E, visual and action parity, accessibility, security boundaries, animation and reduced motion, state persistence and actual workflows. Layout target: 110 canonical screens × 17 widths × 2 themes × 3 engines = 11,220 checks. Widths: 320, 360, 390, 430, 640, 641, 768, 820, 844, 960, 961, 1024, 1180, 1181, 1440, 1920, 2560 px. Engines: Chromium, Firefox, WebKit. Layout checks alone do not establish functional or visual parity. Preserve security, capacity and recovery acceptance from the approved target architecture.

## 13. Final report requirements

Report actual before/after structure, created/moved/refactored source, architecture compliance, implemented modules/screens/actions/workflows, before/after test results, fixes, completed and remaining tasks with reasons, migration queue, latest main commit, local application URL, scope compliance, acceptance PASS/PARTIAL/FAIL and next steps. Never claim PASS without evidence.

**Status: APPROVED TARGET STRUCTURE. Implementation and production acceptance remain subject to actual verification.**
