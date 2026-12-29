# Provider Integration

## Local catalog sync coordination

The native catalog commands acquire an exclusive file for each selected provider
under the current user's temporary directory in `socialone-catalog-sync/`
before any upstream read. This includes explicit previews, reconciliation and
replay. A competing command in any checkout sharing that temporary directory
returns `catalog_sync_locked` without making another read. Checkpoints remain
under `backend/.local-cache/provider-sync/` in the originating checkout.
Commands release their own files on completion or handled failure. Following
an abrupt process exit, check the recorded PID, start time and active commands
before clearing a confirmed stale lock. The files do not coordinate separate
hosts or separate temporary directories. PostgreSQL transaction locks still protect staging writes.

Rexzy checkpoints keep the original per-product observation time. Legacy cached
details use the checkpoint start as a conservative lower bound. Replaying a
snapshot does not refresh the price observation time. An older price cannot
replace a newer observation. Provider cost is independent of retail approval.
Staged finalization locks the account before reading the last complete run and
checks its row count. Missing or changed prices abort finalization because
staged product rows alone cannot establish a price observation time.

## Provider routing policy

The central routing policy for this phase is Game Top-up, Mobile Top-up, Cash Cards and slip-readiness through Rexzy, and Social Media Services through ADS4U. Legacy 24Term and 24Social remain historical references and must not be selected as automatic fallbacks. Live purchase operations remain disabled. Provider credentials and status never enable a purchase path by themselves.

The existing `integration` schema is the provider registry and source for provider accounts, API versions, capabilities, credentials references, products/variants, mappings, provider prices/history, routing, balance snapshots, sync runs/items, health, orders/events and reconciliation. Provider-specific tables are not permitted. Stable IDs, exact external IDs, existing mappings and price snapshots must be preserved. Mapping requires explicit admin verification; a name match alone is insufficient.

## Rexzy published API contract

The owner-referenced [Rexzy API documentation](https://rexzy.app/manage/api/docs) publishes `https://rexzy.app/api/v1`, Bearer authorization or `X-API-Key`, and read scopes for products, balance and order history. The client contract inventory contains all 24 Revision 4 endpoint rows (18 GET, 6 POST); all six POST transaction or slip-verification routes are contract-only and have no runtime method. Safe live GET methods cover system balance, catalog, product detail and slip balance. History reads remain disabled by default. Requests are sequentially paced at 30/minute by default and capped at 60/minute. Timeout and retry/backoff are configurable (defaults: 15 seconds, 3 attempts, exponential backoff with jitter); bounded `Retry-After` is honored only within the configured 5-second retry ceiling. Retry applies only to read requests and known transient timeout/rate-limit/upstream errors. Successful product details are atomically checkpointed locally under ignored `backend/.local-cache` with restrictive directory/file permissions; a fingerprint of each provider list invalidates stale checkpoints. A checkpoint is deleted only after the complete snapshot persists to Aiven. Incomplete refreshes leave the prior complete Aiven snapshot intact. `company_id`, order IDs and phone/account values remain strings. Provider examples are not current account data.

On 2026-12-24, live read-only requests using the local backend environment succeeded for all three catalog systems and their product details. Game Top-up returned 60 products and 508 packages; Mobile Top-up returned 6 products and 330 packages; Cash Card returned 7 products and 31 packages. All 73 detail requests returned THB catalog currency and exact decimal amount/cost tokens. A read-only validation found no duplicate amount within a product. The published Revision 4 contract identifies a package by its parent `company_id` and selected `amount`; this composite identity is used internally, not presented as a provider-issued package ID. A later full refresh timed out before any database write; the data below remains the last successful snapshot and was not marked fresh.

Game/mobile/cash-card product examples expose company ID, name, image URL and `choices` with amount, description and price. The provider contract supports `company_id + amount` selection, but does not document a game-server catalog or item-level live availability. Mobile phone input is verified as a string pattern; game input semantics beyond the account string and any server requirements remain unverified. Provider `price` is retained as the total cost for the selected package, not a retail price. The slip-balance GET reported THB 0.25 fee; no verification endpoint was called. Public docs do not verify PromptPay QR creation, payment-status webhook, settlement or fee contracts; PromptPay remains NOT_VERIFIED.

## ADS4U published API contract and use restriction

The [ADS4U API docs](https://ads4u.co/api) document `POST https://ads4u.co/api/v2` with form fields `key` and `action=services`; examples contain `service`, `name`, `type`, `category`, `rate`, `min`, `max`, `refill` and `cancel`. The docs do not establish a universal rate unit/currency, capability contract for every service, or reliable pagination. Preserve raw rate as a decimal string and do not price a service until rate unit/currency are verified. Do not infer current product counts from public marketing pages or sample responses.

The provider's [Terms](https://ads4u.co/terms) restrict collecting service lists, descriptions or prices for commercial benefit and prohibit automated collection. The owner explicitly authorized internal-only read-only inspection and reconciliation, while leaving commercial publication unapproved. `ADS4U_INTERNAL_CATALOG_READ_ENABLED=true` is a local-only gate; `ADS4U_COMMERCIAL_API_USE_APPROVED=false`. The latest direct snapshot returned 4,488 unique service IDs across 560 categories. Reconciliation by provider service ID found 0 added, 6 removed, 47 changed and 4,441 unchanged records. The 47 changed records were refreshed; the six missing IDs (`14016`, `16803`–`16807`) were retained and marked `unavailable`. The replay recorded 4,488 unchanged and six missing records with no duplicate rows. The staged data retains raw rate/bounds strings and unpublished state. Currency, rate unit, required inputs and per-service policy acceptance remain unverified, so no provider price, mapping, canonical catalog item or public listing was created. Status and refill-status reads stay disabled by default. Do not publish services until rights and service suitability are established.

## Credential and transaction controls

`.env.example` contains placeholders only. Store keys in the ignored, permission-restricted local `backend/.env`; never put keys in Aiven configuration, database rows, logs, traces, API responses, Frontend bundles or Git. Rexzy and ADS4U keys must be separate. Rexzy uses the owner-approved Mac loopback SOCKS5 tunnel with remote DNS, strict HTTPS verification, an exact Rexzy origin allowlist, redirect rejection and fail-closed behavior. Tested Rexzy read endpoints accepted the observed static egress. ADS4U and other services remain direct. No provider IP allowlist was changed.

`LIVE_PURCHASE_ENABLED=false` is enforced in the current environment schema. Provider runtime clients expose allowlisted reads only; they contain no order/refill/cancel/subscription operation. No provider retry is performed. This phase must not create provider orders, refund, purchase cash cards, verify a charged slip or initiate PromptPay. Unknown provider state must remain unresolved and be reconciled; it must not trigger fallback or repeated purchases.

## BYShop approved read-only API contract

Owner-approved origin: `https://byshop.me`; `https://app.byshop.me` is approved only for the uncalled license endpoint. BYShop uses direct HTTPS and must not use the Rexzy proxy. The API key is read from local `BYSHOP_APIKEY` only and is never logged or persisted.

- Balance: `POST /api/money`, form field `keyapi`; response `status`, `money` (THB decimal string).
- Products: `GET /api/product`, optional `id` or `category`; fields `id`, `name`, `price` (reseller cost), `img`, `product_info`, `stock`, `status`, `category`.
- History: `POST /api/history`, form field `keyapi`, optional `username_customer` or `orderid`; returned account credentials (`email`, `password`, `username`) must be redacted and never logged or returned in admin summaries.
- Buy (`POST /api/buy`), report (`POST /api/report_fix`) and license activation (`POST https://app.byshop.me/?api`) are prohibited. ID 100 is also prohibited. No purchase, report, activation or paid operation is implemented or called.

Products must remain internal Draft staging. Reseller cost is not a retail price. Commercial rights and resale suitability require review before publication. Do not implement account-sharing or platform access-control evasion. `BYSHOP_LIVE_PURCHASE_ENABLED=false` is enforced.

The guarded BYShop catalog command accepts `--preview` for balance, catalog, detail and category verification without initializing Prisma. From `backend`, with the existing approved credentials in `backend/.env` and both purchase flags false, set `SOCIALONE_BYSHOP_CATALOG_IMPORT_APPROVED=true` and run `node scripts/sync-byshop-catalog.mjs --preview` after the backend build. Staging sync still requires the approved database connection and writes only to internal staging. History remains opt-in and its summary contains order ID, price and time.

For an authorized staging sync, `--verify-idempotency` checks the staged product, variant and price records within the same transaction and reports `replay_verification`. It uses one captured provider snapshot. Repeat submission against the same approved input is a separate acceptance check. Costs must fit the database decimal precision exactly, and a stale observation cannot replace a newer staged observation.


Read-only provider balances and catalog responses are not Wallet transactions. Owner-authorized provider registry and account rows for Rexzy and ADS4U are present; both accounts are read-enabled and `live_order_enabled=false`. Environment-variable credential references are stored without API-key values. The latest successful Rexzy sync at `2026-12-25T04:19:21.336Z` is staged as 73 provider products, 869 provider variants, 863 THB `provider_package_total` cost rows and 863 matching price-history rows; six zero-amount/zero-cost choices are `unavailable` and have no price. An immediate idempotency replay created no duplicates. This is source cost data only: no selling price or retail price history exists. Canonical products/variants/mappings remain as previously provisioned, unpublished and inactive; the import did not publish or create retail prices. ADS4U staging now has 4,488 `staged` and six `unavailable` provider products after lifecycle reconciliation. No provider variants, prices, mappings or public products were created. The guarded local importer is available; the admin `catalog-sync` POST remains a no-write disabled response, and scheduled sync remains disabled while Redis is unavailable.

### Revision 4 operation coverage

Rexzy's 24 contract entries are 18 GET and 6 POST. The 18 GET entries are implemented as client methods or explicitly default-off restricted reads. All six POST transaction or slip-verification routes are contract-only and have no runtime method. ADS4U's 10 actions are represented in the contract inventory. `balance` and the owner-authorized internal `services` read are verified; `status`/`refill_status` remain default-off; `add`, both refill forms and `cancel` remain transaction-disabled and absent from the runtime client. No provider mutation, charge, financial posting or purchase occurred during catalog import.

## Supporting integrations

- Brevo SMTP: blocked until SMTP host/user/password and verified sender are configured. Preserve STARTTLS/TLS verification and send only authentication/verification/recovery/OTP email.
- Cloudflare R2: blocked until account, bucket, endpoint and narrowly scoped credentials are supplied. Upload stays disabled until signed URL limits, MIME/size checks, scanning and private/public access policy are implemented and tested.
- Redis/BullMQ: `backend/.env` has a local loopback Redis URL. A read-only PING returned `not_running`; do not start Docker. Provider-sync, status-sync, order-processing, outbox and reconciliation workers remain disabled until a real authorized Redis runtime is available.

References: [24Term Provider Specification](../../references/providers/24TERM_PROVIDER_SPECIFICATION.md) is retained as legacy history; it is not active routing evidence.

Phase 09 owner-authorized Aiven update: Rexzy provider reads and catalog sync succeeded over the verified static egress. The current provider snapshot remains 73 products/869 choices, including 863 positive THB cost records and six unavailable zero-value choices. The duplicate replay made no duplicate rows. Existing canonical records and disabled markets remain unpublished; no retail price or provider transaction was added. ADS4U remains internal-only: its 4,488-service/560-category snapshot was reconciled by provider service ID. Six missing records were preserved as unavailable and 47 changed records were refreshed. No canonical ADS4U mapping, price, variant or public catalog data was created.

## Full initial catalog sync — 2026-12-29

Rexzy used the approved static-egress read path for the three `/{system}/products` lists and `/{system}/products/{company_id}` details for game top-up, mobile top-up and cash cards. These are catalog reads; order creation and slip verification are prohibited. Balance and history are separate restricted operations and were not needed for this sync. No transaction endpoint was called.

ADS4U used the read-only `services` action, which is a POST in its API. The internal catalog permission does not grant commercial use. The API response did not establish currency or billing units. `add`, refill and cancel remain disabled; status and refill-status reads are restricted. BYShop remains disabled: its `/product` endpoint was not called, and buy, report and activation remain prohibited.

See [the verification report](../../reports/phase09/FULL-PROVIDER-SYNC-VERIFICATION.md) for current counts, missing fields, image rights, schedule proposals and limitations. The contract inventory distinguishes permitted reads, restricted reads and disabled transactions. Where fees or terms are not established, treat the endpoint as unverified and do not call it for catalog refresh.

## Admin catalog sync controls

`GET /v1/admin/providers/:code/catalog-sync` reads schedule state and the last complete run. The matching `PATCH` saves a recurring interval from 60 to 10,080 minutes. `POST` queues a manual catalog snapshot. Both writes require the current revision, `catalog.manage` and `CATALOG_SYNC_CONTROL_ENABLED=true` in Development. Manual requests and recurrence share one claim per provider. The catalog operation combines the fields returned by the provider's catalog endpoint. Rexzy and ADS4U are the only supported provider scopes.

Execution stays disabled until separately authorized for the pinned development Aiven hostname. The standalone runner supports `--once` and `--watch`. It checks `SOCIALONE_CATALOG_SCHEDULER_EXECUTION_APPROVED`, `SOCIALONE_PROVIDER_CATALOG_IMPORT_APPROVED`, and the exact `SOCIALONE_CATALOG_SCHEDULER_APPROVED_HOST`. The runner only reads authorized catalog endpoints and writes provider staging. A manual failure is visible for operator retry. Rexzy can resume from its checkpoint. Recurring runs start after their configured interval, and an interrupted run retains its state until its lease expires. The latest run summary counts provider transport attempts, including retries. Counts may be unknown if the importer ends without a summary.

Admin catalog reads bypass Redis and use PostgreSQL only. Provider snapshot refreshes do not publish catalog products or overwrite retail prices. Before authorizing execution, verify the approved hostname, provider configuration, rate limits, recovery requirements and live readiness. See [Post Full Sync verification](../../reports/phase09/POST-FULL-SYNC-VERIFICATION.md) for isolated checks.
