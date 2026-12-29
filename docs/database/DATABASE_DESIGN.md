# SocialOne — Database Design

Status: owner-approved 17-schema / 130-table baseline is applied to Aiven. Catalog verification passed: 130 PK, 225 FK, 218 CHECK, 101 unique and 225 non-unique indexes. Prisma Migrate status is up to date, schema diff is empty, and NestJS `/health/database` passed. The owner waived local PostgreSQL/Docker rehearsal and approved `masteradmin` for Development runtime/migration only; separate least-privilege roles remain a Production Release prerequisite.

Architecture alignment: PostgreSQL on Aiven, PostgreSQL multi-schema design, Prisma ORM and Prisma Migrate as the sole migration authority. SQL-specific features Prisma cannot model belong in reviewed SQL migrations controlled by the same migration history. The owner approved direct Aiven application schema migration without local rehearsal and approved existing `masteradmin` credentials as a Development-only exception. A managed recovery point was confirmed before migration. The 17-schema and 130-table inventory is the approved implementation baseline and is now applied to Aiven.

## 1. Architecture

Single Aiven PostgreSQL database `socialone_db` with domain schemas is the approved development target. Prisma ORM models and Prisma Migrate are the application schema and migration authority; PostgreSQL remains the transactional source of truth. Use normalization (3NF as baseline), shared master data, explicit foreign keys and domain ownership. No provider-specific tables or duplicate customer/admin identities. Use cross-schema FKs; schemas are namespaces, not automatic security boundaries. Keep Redis/BullMQ and file storage as separate infrastructure concerns. Local PostgreSQL rehearsal is waived by the owner; verify catalog and permissions directly on Aiven after migration.

## 2. Canonical logical table inventory

Each line specifies table ownership and purpose. `id` is UUID unless a natural key or composite junction key is more appropriate. This inventory is a design proposal, not an executed migration.

### master — shared reference data
- brands: brand/platform/publisher identity and logo asset reference.
- brand_types: configurable brand classifications.
- brand_type_links: unique brand/type pair.
- categories: typed hierarchical categories; parent must share category type.
- category_types: catalog, support, content and other category namespaces.
- countries: ISO country reference.
- currencies: ISO currency code and minor-unit exponent.
- languages: locale codes.
- units: quantity units.
- tags: reusable tags.

### media — shared file metadata
- assets: storage key, bucket, MIME, size, checksum, visibility, uploader, scan status, rights status.
- asset_variants: resized/converted versions of assets.

### identity — central accounts
- users: normalized unique email/username, status, verification timestamps.
- user_profiles: one-to-one user profile, phone, display name, avatar asset.
- user_credentials: password hash, credential version, changed timestamp.
- user_sessions: hashed session token, user, context, expiry, revocation, authentication strength.
- user_addresses: customer addresses.
- user_preferences: locale/theme and general preferences.
- verification_challenges: typed email verification/password reset challenges, hashed token, expiry, consumed timestamp, attempt limits.
- mfa_methods: TOTP encrypted secret or WebAuthn public credential, status.
- mfa_recovery_codes: hashed single-use recovery codes.
- user_status_history: account status transitions and reasons.
- user_consents: policy version and consent history.
- user_deletion_requests: privacy request workflow.

`user_credentials` currently represents the local password credential and cannot store multiple external provider identities. Social login is deferred until after production acceptance. That future change should add a provider identity relation keyed by `(provider, provider_user_id)` with a foreign key to `identity.users`; it must not create provider-specific user tables or auto-link by email. No migration is part of Phase 05.

### access — RBAC and admin
- roles: role code and description.
- permissions: unique operation key.
- user_roles: user/role assignment, grantor, validity.
- role_permissions: role/permission pair.
- invitations: role invitation, hashed token, expiry and acceptance.

### catalog — shared sellable products
- markets: market codes and presentation settings.
- products: market, brand, name, slug, description, publication status.
- product_variants: product, SKU, name, quantity/unit, fulfillment mode, status.
- product_categories: product/category junction.
- product_images: product/asset junction, sort order.
- product_tags: product/tag junction.
- prices: variant, currency, current retail price and effective time.
- price_history: historical retail price changes.
- pricing_rules: markup, fixed pricing and applicable scope.
- input_schemas: versioned customer input contract.
- input_schema_fields: field name, type, required, validation and sensitivity.
- inventory_items: locally controlled stock or stock units.
- inventory_movements: stock reservation, release and consumption history.

Phase 06A uses these existing catalog tables for shared product records, effective-dated retail prices and immutable price history, versioned dynamic input requirements, and stock item/movement history. Do not create provider-specific product tables. Provider cost and live quotes remain deferred to the integration phase; never expose internal cost or provider configuration through public Catalog APIs.

### game — game-specific extensions
- game_details: product PK/FK, publisher and game-specific metadata.
- game_servers: game, region/server code; only verified values.
- variant_details: variant PK/FK, game currency/quantity and game-specific constraints.

### social — social-specific extensions
- service_details: product PK/FK, platform and service characteristics, quantity limits and compliance review state.
- variant_details: variant PK/FK, quantity limits/step and JSONB input constraints. The approved Phase 06C API stores price-basis quantity, estimated delivery and service conditions in this existing JSONB field; dynamic customer input requirements continue to use shared `catalog.input_schemas` and `catalog.input_schema_fields`. No additional social/provider tables or Aiven schema migration are required for this implementation.

### digital — membership, mobile and prepaid
- membership_details: variant PK/FK, duration and delivery method.
- mobile_details: variant PK/FK, operator reference and denomination.
- prepaid_details: variant PK/FK, denomination and redemption conditions.
- delivery_codes: encrypted stock codes, inventory reference, key version and allocation timestamps; join to catalog inventory for state, expiry and movement history. Phase 06D uses AES-256-GCM with random nonces and a separately derived keyed fingerprint for duplicate checks. The encryption key has its own `DIGITAL_DELIVERY_ENCRYPTION_KEY`; it must not reuse the MFA key and must be stored/backed up outside Git. Import is disabled unless an explicit flag and that key are configured. Never persist plaintext, expose ciphertext/code content through APIs, or put codes in audit/log fields.

Digital Membership, Mobile Top-up and Prepaid share catalog products, variants, prices, input schemas, master brands/categories and markets. Mobile number input stays a string; its network-specific format is configured per variant in the shared input schema. Affiliate offers use `marketplace.affiliate_programs` and `marketplace.affiliate_offers` and are exposed through separate browse routes; affiliate-only product records stay unpublished in the direct-sale Catalog.

### marketplace — classified listings and affiliate
- listings: game account advertisement, owner/author, publication status; not automatically checkoutable.
- listing_details: listing-specific game/rank/features.
- listing_images: listing/asset junction.
- listing_contacts: authorized contact channels.
- listing_reports: complaints and moderation state.
- gear_details: product or variant extension for gear specifications; choose grain in physical design.
- affiliate_programs: external program configuration.
- affiliate_offers: product, program, destination and offer terms.
- affiliate_clicks: privacy-minimized referral tracking.
- affiliate_conversions: verified conversion and commission amounts.

Phase 06E reuses these Marketplace tables for classified game-account listings, gear catalog extensions and affiliate tracking. Listing asking price and consent to marketplace rules are stored in `listing_details.features` as validated JSON strings/flags because the approved schema has no asking-price columns; listings remain outside commerce checkout. Listing contacts use `listing_contacts.contact_ciphertext` with a distinct `MARKETPLACE_CONTACT_ENCRYPTION_KEY` and an authenticated encryption envelope containing the key version. Preserve each key version for decrypting existing contacts; do not reuse the MFA or digital-delivery key. Contact routes remain unavailable until this key is configured. A contact is shown publicly only after moderator verification. Affiliate clicks retain only offer ID, timestamp and a validated referrer hostname; `session_hash` remains unset. The application does not create conversion records, and only records with a provider-set `verified_at` contribute to verified conversion/commission reports. Gear images and listing images link to existing Media assets; uploads remain disabled until the approved storage/scanning flow is configured.

### content — CMS and marketing
- activities: news, activities, editorial content and publication dates.
- activity_assets: activity/asset junction.
- activity_targets: typed market/product/game targets; enforce actual references.
- activity_placements: homepage and market placements, order and schedule.
- promotions: promotion definition and validity.
- promotion_conditions: eligibility and usage conditions.
- promotion_products: promotion/product or variant scope.
- promotion_redemptions: customer/order usage history.

### commerce — unified purchase lifecycle
- carts: customer cart and state.
- cart_items: variant, quantity, validated input reference.
- orders: customer, order number, currency, totals and lifecycle state.
- order_items: variant reference, immutable product/price/quantity snapshots.
- order_status_history: state transition, actor and reason.
- order_addresses: immutable delivery address snapshot when needed.
- fulfillments: order item, fulfillment unit, delivery method and status.
- receipts: receipt number, order/payment reference, immutable issued details.
- favorites: unique user/product pair.

### finance — financial integrity
- wallets: user/currency and associated ledger account; optional transactionally maintained balance projection.
- ledger_accounts: account code, currency, account type and owner reference where applicable.
- ledger_transactions: journal header, business reference, idempotency, posting state.
- ledger_entries: journal/account, debit or credit, positive amount in minor units.
- payment_methods: enabled payment channels.
- payment_intents: payment purpose (order or wallet funding), amount, currency, expiry.
- payment_transactions: gateway/account, external transaction ID, verified settlement status.
- refunds: original payment/order reference, amount, reason, status.
- reconciliation_runs: reconciliation scope and execution status.
- reconciliation_items: discrepancies and resolution references.

### integration — multi-provider API
- providers: provider code, adapter identifier, status.
- provider_accounts: provider, environment, account identity, read/live enablement.
- provider_api_versions: provider API version and verified contract metadata.
- provider_credentials: account, external secret reference, rotation status; no plaintext key.
- provider_capabilities: account/version/operation, supported/unsupported/not documented/not verified, evidence date.
- provider_products: account, external product ID as text, source metadata and sync state.
- provider_variants: provider product, external package/service ID as text, availability.
- provider_mappings: internal variant to provider variant, verified equivalence and review status.
- provider_prices: current cost, currency, pricing basis and freshness.
- provider_price_history: historical costs.
- provider_routing_rules: eligible mapping, priority, policy, fallback constraints.
- provider_spending_limits: account limits and policy period.
- provider_orders: fulfillment reference, account, API version, stable client reference, external order ID, cost snapshot, raw and normalized state.
- provider_order_attempts: attempt metadata, outcome, correlation ID, redacted error.
- provider_order_events: status changes and verified upstream events.
- provider_balance_snapshots: account balance/currency at observation time.
- provider_sync_runs: full/incremental sync status and completeness.
- provider_sync_items: per-item import outcomes.
- provider_health: last success/error, availability and health summary.

### support — customer support
- tickets: user, category, optional order, status and assignee.
- ticket_messages: ticket, author, visibility and message.
- ticket_attachments: message/asset junction.
- reviews: verified purchase reference, author, rating, moderation state.
- review_images: review/asset junction.

### notification — shared notification service
- notifications: recipient, type, content reference, read timestamp.
- templates: versioned notification templates.

Use in-app notifications for login, order, payment, receipt, support and promotion notices. SMTP is restricted to account verification and password recovery/reset; it is not a general notification or marketing transport. Receipts remain available from the website.
- deliveries: channel, attempt and delivery result.
- preferences: user/channel/type preferences.

### audit — governance and security history
- events: actor, role snapshot, operation, entity type/id, result, reason, request/correlation IDs, timestamp.
- event_changes: audit event, field name, redacted before/after values.
- activity_events: meaningful customer/admin activity, not every mouse movement.
- security_events: login attempts, MFA, session revocation, denied access, credential changes and privileged actions.
- export_events: export scope, actor, reason, outcome and timestamp.

### system — shared operational controls
- settings: typed configuration, not secrets.
- feature_flags: controlled feature enablement.
- approval_policies: operation and threshold rules.
- approval_requests: immutable proposed action, payload digest, requester, expiry, state.
- approval_decisions: approver, decision, reason, timestamp and step if required.
- outbox_events: durable transactional event, dispatch state, retry metadata.
- inbox_events: source/account/event ID, verification and processing state; deduplication.
- idempotency_keys: principal/operation/key, request digest, result reference, expiry.
- scheduled_jobs: durable schedule definitions where required; BullMQ handles execution.

## 3. Shared data and consolidation rules

- Customer/Admin/Owner share identity.users, profiles and sessions; access roles determine permissions. No duplicate admin login table.
- Brands, publishers, social platforms, mobile operators and membership brands share master.brands with typed links.
- Categories share typed master.categories. Markets remain catalog.markets because market behavior is distinct.
- Products and packages share catalog.products/product_variants. Market-specific attributes use extension tables, not duplicate price/order tables.
- All file metadata lives in media.assets; domain junctions preserve ownership and access rules. Public and private objects use appropriate separate storage/access policies.
- Retail prices and provider costs remain separate. Historical snapshots are intentional duplication.
- All checkoutable markets share commerce.orders/order_items; classifieds and affiliate redirects are not automatically purchases.
- All providers share integration tables; adding a provider means adding adapter/config/mappings, not a new schema.
- All CRUD audit records share audit.events/event_changes. Security and technical logs remain separate by purpose.
- All approval operations use system approval tables; domain services validate and execute approved actions.

## 4. Relationships (logical ERD)

```mermaid
erDiagram
 USERS ||--o{ USER_ROLES : assigned
 ROLES ||--o{ USER_ROLES : assigned
 ROLES ||--o{ ROLE_PERMISSIONS : grants
 PERMISSIONS ||--o{ ROLE_PERMISSIONS : defines
 BRANDS ||--o{ PRODUCTS : brands
 PRODUCTS ||--o{ PRODUCT_VARIANTS : contains
 PRODUCTS ||--o{ PRODUCT_CATEGORIES : classifies
 CATEGORIES ||--o{ PRODUCT_CATEGORIES : classifies
 PRODUCTS ||--o{ PRODUCT_IMAGES : displays
 ASSETS ||--o{ PRODUCT_IMAGES : references
 PRODUCT_VARIANTS ||--o{ PRICES : priced
 PROVIDERS ||--o{ PROVIDER_ACCOUNTS : owns
 PROVIDER_ACCOUNTS ||--o{ PROVIDER_PRODUCTS : imports
 PROVIDER_PRODUCTS ||--o{ PROVIDER_VARIANTS : contains
 PROVIDER_VARIANTS ||--o{ PROVIDER_MAPPINGS : maps
 PRODUCT_VARIANTS ||--o{ PROVIDER_MAPPINGS : maps
 USERS ||--o{ ORDERS : places
 ORDERS ||--|{ ORDER_ITEMS : contains
 PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : purchased
 ORDER_ITEMS ||--o{ FULFILLMENTS : fulfills
 FULFILLMENTS ||--o{ PROVIDER_ORDERS : dispatches
 PROVIDER_ACCOUNTS ||--o{ PROVIDER_ORDERS : receives
 PROVIDER_ORDERS ||--o{ PROVIDER_ORDER_ATTEMPTS : attempts
 PROVIDER_ORDERS ||--o{ PROVIDER_ORDER_EVENTS : tracks
 USERS ||--o{ WALLETS : owns
 LEDGER_ACCOUNTS ||--o{ LEDGER_ENTRIES : records
 LEDGER_TRANSACTIONS ||--|{ LEDGER_ENTRIES : contains
 PAYMENT_INTENTS ||--o{ PAYMENT_TRANSACTIONS : settles
 PAYMENT_TRANSACTIONS ||--o{ REFUNDS : refunds
 USERS ||--o{ TICKETS : opens
 TICKETS ||--o{ TICKET_MESSAGES : contains
 EVENTS ||--o{ EVENT_CHANGES : records
```

## 5. Multi-provider requirements

Support many providers, accounts, environments and API versions. Examples: 24Term, 24Social, prospective AIM UP and Rexzy; actual capabilities, contracts and authorization must be verified. Preserve external identifiers exactly, including leading zeros. Scope uniqueness by actual provider account/namespace and external ID; version aliases must not create duplicate upstream orders. Separate read authorization and live purchase authorization. Secret presence never enables purchases. Use verified HTTPS hosts, bounded timeouts, rate limits, response validation and redacted logs. No arbitrary endpoint execution from admin settings.

Catalog sync: stage, validate, deduplicate and upsert; preserve last-known-good on failure; mark missing unavailable only after confirmed complete sync. Draft until reviewed. Mapping must verify region, denomination, quantity, fulfillment semantics and input requirements, not just names. Normalize cost comparison by currency, fees and pricing basis; use exact decimals for exchange rates and fractional upstream unit costs. Store actual charged amount separately from estimated cost. Routing checks availability, capability, freshness, spending limits and policy. Do not select cheapest blindly.

Order lifecycle: persist fulfillment and stable reference before dispatch; one active unresolved dispatch per fulfillment unit. Timeout/unknown outcome goes to reconciliation, not automatic fallback or refund. Retry only when documented idempotency or definitive non-execution makes it safe. Preserve raw upstream state and map to normalized state. Verify webhook signatures and deduplicate; polling where webhook unsupported. Record upstream refund separately from customer refund. Provider incidents and high-volume API telemetry go to observability; durable business evidence stays in PostgreSQL.

## 6. Financial and transaction rules

Use BIGINT minor units for settled money, currency FK and exact NUMERIC for fractional rates/costs. THB 100.00 = 10000 satang. Serialize BIGINT safely across JSON contracts. No floating-point money. Ledger entries positive with explicit debit/credit; posting must enforce balanced entries per currency atomically, using reviewed SQL constraints/procedure where row-local constraints alone are insufficient. Posted journal immutable; correction by reversal. Wallet balance is a transactionally maintained projection, never an arbitrary admin update. Lock relevant accounts, prevent negative available balance and duplicate settlement. Reserve funds before fulfillment, capture once after completion, and release only after a confirmed failure/cancellation; unknown outcomes remain reserved. Order state, ledger posting and outbox event commit atomically where applicable. Never hold a DB transaction open across an external API call. Payment callback verification, unique external settlement ID, amount/currency validation and idempotent posting are mandatory. Refunds cannot exceed eligible settled amount. Recognize deferred revenue until delivery and sales revenue after completion. Provider settlement is recorded against provider payable/clearing only after a verified adapter supplies authoritative settlement evidence.

Example: funding 500 THB debits cash/clearing and credits wallet liability. Spending 100 THB debits wallet liability and credits appropriate order clearing/revenue account according to recognition policy; remaining wallet 400 THB. Illustrative only.

Order snapshots: product/variant names, quantity, unit price, discount, total, currency, quoted cost and validated metadata. Actual provider cost recorded separately. Encrypt sensitive fulfillment inputs and limit retention; do not place credentials in generic JSON snapshots.

## 7. User/admin CRUD and permissions

Roles proposed: OWNER, SUPER_ADMIN, PRODUCT_ADMIN, ORDER_ADMIN, FINANCE_ADMIN, PROVIDER_ADMIN, CONTENT_ADMIN, SUPPORT_ADMIN, AUDITOR, CUSTOMER. Multiple roles per user. Permission keys e.g. users.read/create/update/suspend/delete, products.read/create/update/publish, orders.read/update, finance.read/adjust, providers.read/configure/live_order.enable, audit.read, admin.manage. Default deny and backend object-level authorization. Admin MFA mandatory before production; step-up authentication for sensitive operations. Prevent self-escalation and removal of last owner. Revoke sessions on suspension or security-sensitive changes. Owner-only operation policy where appropriate; independent approval when staffing allows, explicit owner-controlled exception policy otherwise, never fake a second approver.

CRUD: create with actor; read with authorization; update with optimistic concurrency/version where needed; archive/soft delete only suitable records; restore with permission; publish after review. No deletion of posted ledger or transaction history through CRUD. Privacy deletion/anonymization follows applicable retention requirements. Sensitive changes require reason and audit. Bulk changes use bounded jobs and per-item results. Approval request binds exact action/payload digest, expires, cannot be replayed; recheck authorization and business state at execution.

## 8. Logging and security

Audit fields: id, actor_user_id nullable for system actors, actor_type, role snapshot, action, entity_schema/type/id, outcome, reason, request_id, correlation_id, occurred_at, minimized IP/user-agent where justified. Changes store redacted before/after values. Successful business mutation and audit event commit together; denied/failed actions need separate durable recording so rollback does not erase them. Append-only runtime permissions; separate reader/export permissions. External tamper-resistant archive for higher assurance. No password, OTP, API key, session token, recovery code, raw sensitive provider payload or unallocated stock code in logs. Retention and access policies required. Pino/OpenTelemetry/Loki for technical logs; Prometheus/Grafana for metrics; no high-volume telemetry duplication in primary DB.

## 9. Physical design conventions and constraints

- snake_case schemas/tables/columns; plural table names; id and entity_id naming.
- UUID primary keys by default; composite unique keys for junctions. TIMESTAMPTZ UTC; explicit created_at/updated_at where relevant. No updated_at on immutable events unless needed for processing state.
- NOT NULL, FK, CHECK, UNIQUE constraints according to semantics; RESTRICT deletion for historical transactions. Index referencing FKs where query/delete workload warrants it.
- Unique normalized email/username, role code, permission key, SKU, scoped product slug, user/role and role/permission pairs, user/product favorites, provider namespace/external IDs, payment external IDs, scoped idempotency keys.
- Enforce one-to-one extension PK/FK and matching product type. Typed category relationships must prevent cross-type parent/assignment errors.
- Index orders(user_id, created_at), orders(status, created_at), order_items(order_id), ledger_entries(account_id, transaction_id), provider_orders(account_id, external_order_id), provider sync/status, unread notifications, audit entity/time and actor/time. Use pg_trgm/FTS after validating Thai search behavior and workload.
- JSONB only for flexible metadata, versioned input schemas, redacted snapshots and audit changes; not a substitute for core relational fields.
- Partition large append-only tables only when measured workload/retention justifies it. Use pagination and bounded queries; no unbounded admin export.
- Database roles: separate owner/migrator, API, worker, auditor, reporting and backup privileges; revoke unnecessary PUBLIC grants; least privilege per schema/table; no runtime DDL or direct frontend database access. Verify pooler and migration direct connection configuration.

## 10. Implementation and acceptance plan

1. Keep the approved logical and physical design, API requirements, V49 110-screen inventory and approved architecture as implementation inputs. Review documented gaps and policy dependencies in `DATABASE_PHYSICAL_DESIGN.md` before adding any table; do not treat legacy runtime state as the target schema.
2. Reviewed the column-level dictionary against the Prisma models; Prisma Migrate applied the initial multi-schema revision to Aiven PostgreSQL 18.7. Local rehearsal and acceptance were waived by the owner.
3. Resolve explicitly: referral/check-in/benefits, stock code lifecycle, order cancellation/notes, provider refund/reconciliation, payment webhook deduplication via inbox, approval steps, typed content targets and inventory reservation. Extend inventory only where existing shared tables cannot express required semantics. Do not silently drop features.
4. Prisma models and the initial migration now live under `backend/prisma/` with explicit schema names. Keep demo data separate and do not add seed data until each reference-data owner and idempotent upsert behavior is accepted.
5. Migration order: master/media/identity/access (resolve FK cycles), catalog/extensions/content, commerce/finance/integration, support/notification/audit/system; actual dependency graph governs order. Use expand/backfill/validate/contract for existing data. Preserve old records, backup and test restore; no destructive reset.
6. Local CRUD, concurrency, load, performance and destructive tests are `SKIPPED_BY_OWNER` for this direct-development phase. Verify migration structure, role grants, and application connectivity on Aiven without writing test data or changing existing data.
7. Static migration counts and PostgreSQL catalog counts match. Runtime database health passed. Keep Master V4; main only; no push/deploy.

## 11. Scope and limitations

This is the consolidated logical baseline (17 schemas, 130 listed tables) with generated Prisma models and an initial migration. The migration is applied to Aiven; catalog counts match, Prisma reports the schema up to date with no diff, and the NestJS database health endpoint passed. The owner waived local rehearsal and approved `masteradmin` for Development runtime and migration only. Backend API implementations for Phases 05 and 06A–06G are tracked in the master and API contract; frontend screens and finance live-transaction acceptance remain separate work.


Phase 06G adds NestJS domain logic over these existing tables without adding a table or migration. Money remains BIGINT minor units and JSON serialization uses decimal strings. Logical account codes are `wallet.customer.<user_uuid>` (credit), `payment.clearing` (debit), `wallet.reserved` (credit), `sales.revenue` (credit), `sales.deferred` (credit), `provider.payable` (credit), `refund.clearing` (credit), and `payment.fees` (debit), each provisioned by currency and `test`/`live` ledger scope. These are application definitions only; no Aiven Ledger Account records were created. The existing schema supports reservation lifecycle without another table: a posted `wallet_reserve` journal is the reservation record, referencing the locked `commerce.orders` row; terminal `wallet_capture` or `wallet_release` journals reference the reservation transaction ID. Reserve decreases `available_minor` only, capture decreases `balance_minor` only, and release restores `available_minor` only. The internal wallet service locks the order and reservation, then locks ledger accounts in sorted order and wallet projection rows, uses idempotency, and writes transactional outbox events. Unknown provider/order outcomes remain reserved. A reversed terminal reservation action is held for reconciliation instead of being replayed or automatically reopened. Verified payment credit, backend-priced order debit and approved internal wallet refunds post through the same balanced ledger path. Deferred revenue is reclassified to sales revenue only after the order reaches completed status. Posted journals are immutable and corrected only by reversal, with reversal projection rules for reserve/capture/release. Refund requests require verified settlement for payment-backed refunds or a posted wallet debit for order-backed refunds, then enforce cumulative refund limits under locks. Manual reconciliation checks available balances against wallet liability and total balances against liability plus open reservations, creates discrepancies and never repairs balances. Payment-provider contracts cover create/status/verify/refund/settlement/reconciliation, with no live adapter. Logical account rows are not provisioned and live integrations are disabled. Do not infer runtime integrity acceptance from unit tests; PostgreSQL transaction/concurrency checks remain NOT_RUN before enabling financial use.

Phase 06H–06J reuses existing commerce carts/orders/order items/status history/fulfillments/receipts/favorites, catalog inventory and digital delivery-code rows, content promotion redemptions, finance reservations, system idempotency/outbox and notification/support/review/reporting tables. Checkout is one serializable transaction: lock the owned open cart, re-read effective price and product state, validate dynamic inputs, check stock, re-evaluate promotion limits, create immutable order snapshots and fulfillment placeholders, reserve inventory and wallet funds, write redemption/outbox, and close the cart. Inventory reservation uses row locks with `SKIP LOCKED`; codes are allocated but never exposed or delivered by this phase. The existing baseline lacks persisted review reports. An additive `support.review_reports` Prisma model and migration are prepared locally with reporter/review FKs, one-report-per-user/review uniqueness, moderation state checks and indexes; it has not been applied to Aiven and needs explicit schema approval. Sensitive checkout inputs use a purpose-specific AES-256-GCM key in the existing ciphertext columns; the key is not configured, so sensitive-input flows fail closed. No Aiven writes were made. Runtime database concurrency and end-to-end business acceptance remain NOT_RUN.

Phase 07 provider integration reuses the existing `integration` tables; no provider-specific table or migration was added. Shared admin reads cover registry, sync runs, health, imported products/prices, mappings, balances and a read-only catalog preview. Provider reads require an enabled client and local credentials; ADS4U remains internal-only and unpublished under the owner-authorized read scope. Catalog sync is exposed only through the guarded local importer; the admin sync POST remains disabled. Verified staged counts are 73 Rexzy products, 869 package variants, 863 exact THB package-cost/history rows, six unavailable choices, 4,488 staged ADS4U services and six retained unavailable ADS4U records after provider-ID reconciliation against the current 560-category snapshot. Owner-authorized reference provisioning created disabled markets and the package unit; 73 canonical Rexzy products, 863 variants and 863 mappings remain draft/inactive/unpublished. ADS4U rate currency/unit/input semantics are unverified, so it has no canonical mappings or prices. PromptPay and chargeable slip verification remain NOT_VERIFIED/disabled. Live provider purchase paths remain blocked at the server configuration boundary.

Phase 09 owner-authorized data update supersedes the earlier canonical-catalog absence statement: seven disabled market rows and the required Thai locale, Thailand country and package unit now exist. Rexzy has 73 draft products, 863 inactive canonical variants and 863 pending/inactive mappings. Six zero-amount variants remain provider-only and unavailable. Mobile phone input references are draft; game account/server rules remain unverified. Retail prices and category/brand links remain absent; ADS4U remains internal-only. No schema change or purchase transaction occurred.

## Catalog processing boundary

Publication readiness is evaluated from stored records. The protected
`GET /v1/catalog/admin/products/:id/publication-readiness` returns blocker codes
without provider calls. Publishing locks the product and rechecks the active
market and category, effective market-currency retail price, fulfillment
availability, and any required verified provider mapping. Social services also
require approved compliance review. ADS4U requires the commercial-use flag and
BYShop requires its enabled configuration. Unknown stock is not treated as
available. Publication does not enable live orders or create prices or inventory.

Admin Catalog uses `PATCH /v1/catalog/admin/products/:id/publication` with
`catalog.manage`, the requested status (`published` or `draft`) and the last read
`row_version`. The transaction permits draft-to-published or published-to-draft,
checks the version, records the new version and writes an audit event. Publishing
also requires owner-approved pricing and matching distribution rights. Withdrawal
remains available when eligibility has lapsed. Concurrent changes return 409 and
the operator reloads before retrying.

Admin Catalog can evaluate up to 25 draft rows per requested page in one
repeatable-read snapshot. It loads the draft relationships together and uses
the same evaluation as the individual readiness endpoint. The list is advisory.
The publication transaction locks the selected product and repeats the checks.

The existing unique product/asset pair and partial unique primary-image index
support changing the primary without deleting the previous image. All image
changes require a draft. The primary selection checks the product version,
revalidates the asset, demotes the previous primary and upserts the chosen link.
The version increment and audit commit with the link changes.

Provider preview includes a review-only category suggestion. Rexzy uses its
verified system and company identity. ADS4U and BYShop category labels retain
separate provider namespaces and do not imply a product type or publication
approval. Missing or invalid labels produce no suggestion. Suggestions do not
create category rows or change mappings.

Provider snapshots, variants, mappings and provider prices remain in the integration schema. Canonical products, categories, retail prices and inventory belong to the catalog and master schemas. Importing a snapshot does not approve mapping, pricing or publication. Admin catalog preview reads stored records only. Unknown availability and unverified currency or rate units must remain unknown. Aiven migrations require the existing recovery gate.
