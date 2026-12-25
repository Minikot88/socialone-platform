# SocialOne — Rexzy + ADS4U Primary Provider Migration

**Revision:** 2026-12-24, revision 4 — confirmed ADS4U Account page and 10 operation contracts; retain existing .env, GitHub visibility gate, Dynamic IP and all 24 Rexzy contracts

**Mode:** Normal Codex task (not Goal Mode)
**Project:** `D:\git\socialone-platform`
**Principle:** Simple, Practical, Maintainable
**Authorization:** Modify existing project locally; live API read-only; no real purchase/payment or production deployment. Owner requests versioning important environment configuration in GitHub; conditional private-remote and no-secret gate in §6.4 applies before any push.

## 1. Objective and boundaries

Modify the existing SocialOne project, not a new project. Make Rexzy and ADS4U the only active primary providers:

| Existing provider | New primary | Scope |
|---|---|---|
| 24Term | Rexzy | Game top-up, mobile credit/packages, cash card catalog, payment verification where documented |
| 24Social | ADS4U | Social services catalog and order lifecycle, subject to service approval |

Keep legacy adapters, historical source identifiers, orders, ledger records and rollback compatibility. Disable 24Term/24Social routing, sync schedules and automatic fallback; do not revoke their keys or delete historical records. Do not connect other providers.

Preserve existing architecture, frontend design system, locale, database, finance, security, contracts and acceptance criteria. Do not create another repository or replace the technology stack. Do not activate previously excluded markets; Cash Cards/Gift Cards catalog may be supported internally but remain unpublished. Digital Membership and Gaming Equipment remain Affiliate/Referral unless the owner authorizes a change. Game Account Listings remains existing classifieds functionality.

## 2. Assess current implementation first

Read applicable AGENTS.md, SKILL.md, current canonical Master Plan, decisions, phase documents and existing code. Verify git status, commits, active branch, current architecture and current Phase 06 status (including 06G Finance). Do not overwrite unrelated user changes or assume older architecture documents reflect current code.

Inspect:
- Provider registry, adapters, route selection, secrets, sync and scheduled jobs, order/worker/retry paths.
- Catalog, products, packages, provider mappings, prices, markup, VIP, promotions and availability.
- Wallet, ledger, refunds, payment, reconciliation, finance MFA/audit, permissions.
- Shared contracts, API clients, backend/frontend, admin screens, existing tests.
- Existing historical references to 24Term and 24Social.

Summarize gaps and the implementation sequence briefly, then implement within this authorization. Continue independent local work if credentials or vendor access are missing. Do not mark unsupported or untested functions PASS.

## 3. Rexzy integration

Official references:
- https://rexzy.app/manage/api/docs
- https://rexzy.app/manage/api/keys
- https://rexzy.app/manage/api/docs/game-topup
- https://rexzy.app/manage/api/docs/mobile-topup
- https://rexzy.app/manage/api/docs/cash-card
- https://rexzy.app/manage/api/docs/slip
- https://rexzy.app/manage/api/topup-game
- https://rexzy.app/manage/api/topup-mobile
- https://rexzy.app/manage/api/topup-cash-card
- https://rexzy.app/manage/api/bank-slip
- https://rexzy.app/manage/api/bank-qr
- https://rexzy.app/terms

Owner-supplied Rexzy API documentation and account screenshots dated 2026-12-24 confirm REST base `https://rexzy.app/api/v1`, per-system read/write scopes, one allowed IP per account and the API envelope below. Verify individual endpoint paths and system-specific payloads against current official authenticated docs before implementing. Do not invent endpoints, parameters or responses. If docs need access, record the blocker and ask for the relevant documentation without requesting secrets in chat.

### 3.1 Game top-up
- Read all supported game products, details, available choices and prices from the real API, respecting pagination.
- Map provider company/product IDs, choices, face value, wholesale price, currency, descriptions, images when supplied, availability and required player/account/server/zone inputs.
- Do not hardcode game/package counts or publish choices with zero, invalid or unverified prices.
- Preserve stable internal IDs, distinguish variants and regions, do not map by similar names alone.
- Support order creation contract in test mode only; status, history, failures, credit refund and reconciliation according to docs.
- The 6 game endpoints and exact scopes are confirmed by the supplied system-specific documentation; see §3.7. POST order is prohibited live.

### 3.2 Mobile top-up
Read all API-supported networks, face values and add-on packages only where actually returned (AIS, TrueMove H, dtac, my by NT are prior UI observations, not confirmed API coverage). Map required field validation, network, prices and availability. The documented order contract requires a 10-digit phone number beginning with 0; retain as string. Simulate orders only. See §3.7.

### 3.3 Cash card / Gift Card
Read available products/choices, price and availability for all API-exposed cards (examples: @CASH, Battle.net, LINE Prepaid, PlayStation Store, Riot, Roblox, Starbucks e-Coupon, Steam Wallet and TrueMoney). Do not hardcode this list. Do not buy or reveal actual codes. Successful cash-card orders contain sensitive PIN/code in result.message; redact before logging/serialization and avoid live cash-card history imports unless separately necessary and explicitly authorized. Use synthetic test codes only. Support internal catalog/config only, keep publicly disabled unless already in approved scope; do not create a new marketplace.

### 3.4 Bank slip and PromptPay
- Inspect documented external slip verification using image/QR payload, response fields, duplicate reference prevention, amount/recipient checks, fraud/error handling, audit and reconciliation.
- Detailed slip docs now show three verification methods and example fee_per_slip / charged of THB 0.20. Earlier UI observation THB 0.25/check conflicts with this example. Actual account fee must be read from GET /slip/balance (no charge if confirmed); neither value is a confirmed current account rate. Chargeable verification is forbidden live; test with clearly labeled fixtures only. See §3.7.
- Bank PromptPay displayed THB 0.30/transaction previously; external REST endpoint/permissions not confirmed. Inspect official docs. If unverified, mark NOT_VERIFIED; do not invent an endpoint or enable live payment.
- Reuse existing Finance Module; slip verification alone is not a complete Payment Gateway.

### 3.5 Confirmed Rexzy protocol (owner-supplied official documentation)
- HTTPS REST, JSON UTF-8; every request authenticates with `Authorization: Bearer <key>` OR `X-API-Key: <key>`; use one method, not both. Key is shown in full only at creation; vendor stores hash only.
- Success envelope: `success: true, data: {...}, request_id: "..."`. Error envelope: `success: false, error: {code, message}, request_id: "..."`. Parse both HTTP status and envelope, validate schema, retain request_id for support (never retain secret or sensitive target/payload in logs).
- Paginated order/slip history uses `page` (starts 1), `per_page` (1–100, default 20). Product list examples document no query parameters and show items + currency, not a pagination envelope; do not add unsupported query parameters. Handle all documented pages, duplicates, partial snapshots and empty/error responses safely. Only account-owned data is returned.
- Vendor limit 60 requests/min/key; start conservatively at 30/min/key and honor `Retry-After` on 429. Coordinate manual/background sync across workers using existing limiter; no stress test on live API.
- Orders require `Idempotency-Key` (8–64 characters using A–Z, a–z, 0–9, underscore, hyphen). Same key + same request = same result; conflicting request = 409. Implement and test ONLY with fixtures/mock transport. Never resubmit an ambiguous/pending order with a new key.
- Webhook URL is optional, HTTPS only. Final success/failed order triggers `order.updated`; data includes id, system, status, product, amount, price, currency, target, refunded, result and timestamps. Validate HMAC-SHA256 over timestamp + "." + exact raw body, using `x-rexzy-timestamp` and `x-rexzy-signature` (prefix `sha256=`), strict finite timestamp and documented ±300-second window, constant-time digest comparison, reject missing/malformed headers, replay-safe deduplication and idempotent ledger handling. Acknowledge 2xx only after safe handling; vendor retries up to 3 times; polling remains available. Webhook implementation/testing is mock/local only; no public callback or tunnel required and do NOT set vendor URL/secret now.
- Shared game/mobile/card top-up wallet vs separate slip wallet: display separately where confirmed by endpoints. Previously observed top-up funding fee 1.5%, capped THB 10; minimum, fee debit method, tax, partner price and account balance remain unverified.
- Preserve the existing order state machine and outbox/job mechanisms, not a duplicate subsystem. Vendor order status/refund semantics need contract-specific validation.

| HTTP | Vendor error code | Required handling |
|---|---|---|
| 401 | MISSING_API_KEY / INVALID_API_KEY | Credential missing/invalid; pause Rexzy reads, prompt owner; never log key |
| 403 | IP_NOT_SET / IP_NOT_ALLOWED | Pause Rexzy live reads; show allowlist guidance and request_id, no retry loop |
| 403 | INSUFFICIENT_SCOPE | Scope error; show affected capability, no privilege escalation |
| 429 | RATE_LIMITED | Respect Retry-After; bounded backoff |
| 400 | INVALID_REQUEST / IDEMPOTENCY_KEY_REQUIRED / AMOUNT_NOT_AVAILABLE | Validate input; no blind retry |
| 409 | IDEMPOTENCY_KEY_REUSED | Reconcile conflicting request; do not resubmit |
| 402 | INSUFFICIENT_BALANCE | Report insufficiency; never fund or retry paid operation |
| 404 | PRODUCT_NOT_FOUND / ORDER_NOT_FOUND | Reconcile mapping or authorized order reference |
| 422 | SLIP_INVALID | Test-only slip error handling |
| 409 | SLIP_ALREADY_VERIFIED | Test-only duplicate handling; no repeat fee |
| 503 / 500 | SERVICE_UNAVAILABLE / INTERNAL_ERROR | Bounded backoff for allowed reads only; no replay of mutations |

### 3.6 Dynamic IP — Local development (mandatory)
Account screen and supplied documentation confirm **one IP per account, shared by all API keys**, not per key. The provider rejects unconfigured/different source IP with 403 IP_NOT_SET / IP_NOT_ALLOWED. Do not assume a new key exempts IP restriction. Current owner uses home internet with changing Public IP; preserve local development without requiring VPS, fixed IP, VPN, DDNS, Cloudflare Tunnel or production infrastructure. Do not bypass the vendor allowlist.

**Owner setup (manual, one time and whenever IP changes):**
1. Determine Public IPv4 / actual egress IP from the same host/container/network path that sends Rexzy requests. Windows PowerShell: `Invoke-RestMethod -Uri "https://api.ipify.org"`; macOS/Linux: `curl -4 --fail --max-time 10 https://api.ipify.org`. These are illustrative external IP checks, not vendor APIs; do not send credentials or account information. If VPN, CGNAT, split egress, Docker or IPv6 changes the path, verify the backend's real egress rather than the browser/host guess. Do not register localhost/private IP/example IP.
2. Owner opens https://rexzy.app/manage/api/keys, verifies impact on every key and existing integration sharing this account, enters the current egress IP and saves; leave Webhook URL empty. Do not automatically change vendor settings; never reset/revoke keys to resolve IP mismatch. Confirm whether changing IP preserves existing keys via a safe read-only check; do not promise this without evidence.
3. Owner records the actual registered IP in SocialOne's existing Provider Settings or config, not as a claim of vendor-side verification. On IP change repeat steps 1–2, update recorded IP, test an allowed free read, then resume sync.

**Implement using existing Provider Management / config / scheduler:**
- Display Rexzy registered IP (owner-entered), detected backend egress IP if known, source/check time, status (MATCH / MISMATCH / UNKNOWN / IP_NOT_SET / IP_NOT_ALLOWED or equivalent existing enums), last successful API read, masked key readiness and last request_id. Match is local comparison, not proof that vendor allows it. Only a successful authorized vendor read confirms live connectivity.
- Explicit admin-only Check IP / Copy IP / Test Connection / link to vendor page / Resume Sync; reuse existing RBAC, audit, i18n and UI patterns. Never expose IP or provider secrets to customers; avoid logging full IP outside restricted admin/audit use.
- Egress lookup is optional/owner-authorized, fixed trusted HTTPS host, no redirects, bounded timeout/size/cache, no key or PII sent, validate IPv4/IPv6 format. Reuse existing approved capability if available; otherwise support manual detection plus vendor error handling with minimal complexity. Never accept arbitrary URL/proxy input or use inbound client/X-Forwarded-For as backend IP. Unknown/lookup failure is not proof of mismatch; show UNKNOWN, avoid blocking unrelated local development, allow authorized manual non-billable connection test when appropriate.
- Before live Rexzy sync, if known mismatch or IP_NOT_SET/NOT_ALLOWED from vendor, hold future Rexzy read jobs, stop tight retries, retain last successful catalog, price and balances as stale with timestamp. Do not delete inventory, overwrite prices with zero, trigger fallback or charge customer wallet. Do not make stale/unverified price sellable under existing price guards.
- ADS4U, Test Wallet, existing local mock flows and unrelated services continue independently. No whole-system outage. After owner updates allowlist and local registered IP, a confirmed successful free read permits admin resume; reuse existing scheduler and persist pause across restart if applicable. Scheduled read sync remains opt-in and disabled initially.
- Never auto-update Rexzy IP by scraping/browser automation, reverse-engineered endpoint or credential reuse; do not use proxy hopping. For future staging/production, plan stable authorized egress IP only on separate approval; one IP/account may require a distinct vendor account or coordinated single egress to support multiple environments. Do not use shared work/organization infrastructure for this personal project.
- Test in local fixtures: match, mismatch, lookup timeout/invalid output, missing registered IP, 403 codes distinguished from invalid/missing key or insufficient scope, repeated failures pause without retry storm, cached snapshot preserved, successful manual recovery, no Rexzy writes, ADS4U unaffected. Do not deliberately change real IP or send unauthorized requests to test denial.

### 3.7 Detailed Rexzy API contract — 24 documented method/path combinations

Source: owner-provided copies `Markdown ที่วาง(1).md` (slip and game) and `Markdown ที่วาง (2).md` (mobile and cash card), supplied 2026-12-24. Both are documentation excerpts, not live responses. Their final cash-card/game history examples and mobile history example are truncated; examples also contain inconsistent sample product IDs and amounts. Use exact field definitions and verified real read responses, not example values as product data. The following normalized contract makes this prompt self-contained; do not need the two source files to begin local implementation. Reconfirm any undocumented behavior against official docs or permitted real reads. No live mutation tests.

All paths below are relative to `https://rexzy.app/api/v1`. Enforce exact method/path/scope permissions and distinguish GET from POST. 18 GET contracts, 6 POST contracts. Live reads are allowed solely when free, needed and authorized; history reads containing unrelated personal data or codes are not part of normal sync.

| Module | HTTP | Path | Exact scope | Mode |
|---|---|---|---|---|
| Slip | GET | /slip/balance | slip:read | LIVE_READ |
| Slip | GET | /slip/history | slip:read | Restricted authorized read only; default off |
| Slip | GET | /slip/history/{id} | slip:read | Restricted authorized read only; default off |
| Slip | POST | /slip/verify/base64 | slip:verify | MOCK ONLY |
| Slip | POST | /slip/verify/payload | slip:verify | MOCK ONLY |
| Slip | POST | /slip/verify/image | slip:verify | MOCK ONLY |
| Game | GET | /game-topup/balance | game_topup:read | LIVE_READ |
| Game | GET | /game-topup/products | game_topup:read | LIVE_READ |
| Game | GET | /game-topup/products/{company_id} | game_topup:read | LIVE_READ |
| Game | GET | /game-topup/orders | game_topup:read | Restricted authorized read only; default off |
| Game | GET | /game-topup/orders/{order_id} | game_topup:read | Restricted authorized read only; default off |
| Game | POST | /game-topup/orders | game_topup:order | MOCK ONLY |
| Mobile | GET | /mobile-topup/balance | mobile_topup:read | LIVE_READ |
| Mobile | GET | /mobile-topup/products | mobile_topup:read | LIVE_READ |
| Mobile | GET | /mobile-topup/products/{company_id} | mobile_topup:read | LIVE_READ |
| Mobile | GET | /mobile-topup/orders | mobile_topup:read | Restricted authorized read only; default off |
| Mobile | GET | /mobile-topup/orders/{order_id} | mobile_topup:read | Restricted authorized read only; default off |
| Mobile | POST | /mobile-topup/orders | mobile_topup:order | MOCK ONLY |
| Cash card | GET | /cash-card/balance | cash_card:read | LIVE_READ |
| Cash card | GET | /cash-card/products | cash_card:read | LIVE_READ (internal) |
| Cash card | GET | /cash-card/products/{company_id} | cash_card:read | LIVE_READ (internal) |
| Cash card | GET | /cash-card/orders | cash_card:read | Default off; synthetic fixtures only in normal tests |
| Cash card | GET | /cash-card/orders/{order_id} | cash_card:read | Default off; synthetic fixtures only in normal tests |
| Cash card | POST | /cash-card/orders | cash_card:order | MOCK ONLY |

**Catalog and shared wallet contract (game/mobile/cash card):**
- GET /balance returns data.balance and data.currency. All three modules are documented to share one top-up wallet; map to ONE logical wallet and avoid triple-counting or treating differently timed balance reads as simultaneous. Slip wallet is separate. Prefer one shared wallet read for routine balance monitoring; other endpoints may be checked once when needed for capability validation.
- GET /products returns data.items[] with company_id, name, nullable image_url, choices_count; data.currency. This list is documented as all products open for API sale. Details GET /products/{company_id} returns company_id, name, nullable image_url, choices[] of description (may be empty), amount (face value), price (wholesale debit). Obtain actual company IDs from that system's list, URL-encode the identifier safely; never use FREEFIRE for mobile or cash cards based on copied example URLs. Use list currency if detail omits currency and verify consistency.
- Reconcile choices_count vs choice array; preserve source identity (system + company_id + exact amount where unique, stable internal variant ID); reject ambiguous duplicates with same amount, invalid/negative/nonpositive price or amount and incomplete mappings rather than guessing. Description is display label; amount is order selector, not diamonds/points quantity or cost. No assumed discount, no arbitrary face values, no fabricated volume.
- Product list/detail examples do not provide per-game account/server requirements or zone metadata; when not known from approved existing mappings/official docs, mark unverified and keep the item not sellable until validated. Do not infer from a game's name. Compare actual response shape and handle missing/nullable data appropriately.
- Use rate-limited read-only detail fan-out, reuse existing scheduled job, staged atomic/consistent snapshot publication, and never mark missing items discontinued based on partial failed sync. No wholesale real order is required to verify catalog cost.

**Order request/response contract (mock transport ONLY):**

| Endpoint suffix (POST) | Required JSON body | Optional |
|---|---|---|
| /game-topup/orders | company_id (string), amount (number matching choice), account (string) | server (string; required by particular game if verified) |
| /mobile-topup/orders | company_id (string), amount (number matching choice), phone (string, 10 digits starting 0) | none documented |
| /cash-card/orders | company_id (string), amount (number matching choice) | none documented |

All use JSON content type and mandatory Idempotency-Key. New order HTTP 201; replay of identical key + payload HTTP 200 same order, not duplicate debit. Response data: id, system, status, product {company_id,name}, amount, price, currency, target, refunded, result {message,transaction_id,provider_code}, created_at, updated_at. Preserve exact decimal values via existing money convention; redact target and PIN from telemetry. Cash-card successful result.message holds actual voucher code; never render real examples or raw live data in admin/customer/catalog/export/log. Do not hardcode example IDs, sample phone, PIN or body/response amount discrepancies.
- Order status: pending (unknown outcome; never create replacement using new key), processing (received, await final), success (final successful), failed (documented automatic provider-wallet refund once with refunded=true). Distinguish provider refund from SocialOne customer ledger refund; reconcile evidence once, never perform live credit changes. Use existing local order state machine and dedupe. Test status GET and final webhook via fixtures.
- GET /orders/{order_id}: account-specific order ID; no guessing/enumeration. GET /orders: newest first, optional status (pending/processing/success/failed), page, per_page. List example is truncated in all three sections; verify actual metadata and schema if authorized relevant read exists. Do not assume exact totals/fields not shown or import unrelated prior orders. Polling only owner-authorized real existing IDs if needed; normal workflow is mock.

**Slip verification contract (mock transport ONLY for POST):**
- GET /slip/balance returns data.balance, data.fee_per_slip, data.currency. Actual free read is the authoritative account fee; documentation examples fee=0.20 THB, not verified current cost; earlier 0.25 THB was a UI observation. No billable check needed for pricing.
- POST /slip/verify/base64: JSON {base64: string (base64 or data URL)}; POST /slip/verify/payload: JSON {payload: string (QR text)}; POST /slip/verify/image: multipart/form-data field file (JPEG/PNG/WebP, approx. 3 MB maximum, MIME checked from actual bytes, client-generated multipart boundary). Choose one method, not all three. All require slip:verify and are forbidden live in this task. Use synthetic test slips only.
- Successful example data.slip includes trans_ref, amount, date, sender {name,bank}, receiver {name,bank,bank_account,proxy_account}, ref1/ref2/ref3 (nullable); data also contains charged, balance, currency. Successful verification is billed; invalid or duplicate not billed per docs, 409 SLIP_ALREADY_VERIFIED. Never send a failing/duplicate live slip to test policy. All sample identities/references are illustrative, do not persist actual personal data.
- GET /slip/history (newest first) accepts page/per_page; documented response items[] (id, trans_ref, amount, sender, receiver, source, date), fee_per_slip, page, per_page, total. GET /slip/history/{id} accepts id from authorized history and returns item. May include slips from rented shops sharing the key/account. No bulk history ingestion, no cross-tenant exposure; keep restricted and default off.
- The verification service verifies bank data but does not credit SocialOne customer wallet. In mock finance test only: check unique reference, intended registered receiver/account, amount, currency, date/time, duplicate/race and existing manual approval/reconciliation; prevent double credit and PII leaks. Do not treat possession of a slip or provider success alone as payment authorization. Reuse current finance/MFA/audit. PromptPay external API remains NOT_VERIFIED (not covered by supplied 24 endpoints); no real payment or new gateway.

**Contract acceptance additions:** inventory all 24 method/path combinations with exact scopes in existing API contracts/tests, validate documented response shapes and privacy redaction, verify 18 GET routes classified correctly (including restricted history), mock 6 POST routes and prove outbound mutation count=0, never use production funds. Document fee source/currency and actual catalog counts from authenticated free reads only; classify missing/truncated evidence as NOT_VERIFIED. No need to implement redundant public UI for excluded cash-card or payment functions.

## 4. ADS4U integration

Official:
- https://ads4u.co/api
- https://ads4u.co/services
- https://ads4u.co/smm-provider
- https://ads4u.co/terms
- https://ads4u.co/dashboard#tiersSection

Owner-supplied ADS4U API documentation (2026-12-24) confirms every operation uses `POST https://ads4u.co/api/v2` with key + action in form data, JSON response, and the API key is obtained on the Account page. Verify account-specific behavior from permitted live reads. Do not use conflicting marketing-page REST paths such as GET /api/v2/services. Separate read-only POST actions from billable/mutating actions.

### 4.1 Catalog
- Import all categories, service IDs, platforms, service types, rates, rate units, currency, min/max, refill/cancel flags, available parameters and sync timestamps returned by actual API.
- Group by platform/type using verified metadata; support changes and unknown categories without hardcoding counts.
- Catalog coverage includes all returned platforms (e.g. Facebook, TikTok, Instagram, YouTube, X, Telegram, LINE, Discord, Shopee, Twitch, Threads, Spotify and others).
- Importing does NOT authorize publishing all services. Admin review/allowlist is required. Do not enable services that facilitate abuse, fraudulent reviews, artificial monetization, unauthorized reporting or violations of destination-platform rules.
- Retain unknown or incomplete metadata as unverified, never fabricate guarantee duration, performance or safety.
- Support service-specific conditions/requirements as confirmed, including NR, R30/R60/R90/R365, AR variants and lifetime (only as explicitly documented), refill eligibility and cancel availability.

### 4.2 API lifecycle — confirmed ADS4U contract (owner-supplied docs)

Single fixed endpoint `POST https://ads4u.co/api/v2`; the supplied JavaScript example uses FormData with two required fields `key` (server-side credential) and `action`, plus operation-specific parameters. Reuse existing server HTTP client and form encoding; if using multipart FormData let client set boundary, never send key in URL/JSON response/log. Do not assume JSON request bodies or GET are supported. Response format JSON, including arrays, objects and per-item errors. Fixed URL, TLS validation, timeout, redaction and safe response size limits. Initial local rate cap 50 requests/min (vendor previously advertised 100/min), shared across existing workers. Honor Retry-After if returned; no live load tests.

**Ten documented operation variants — all POST, only free reads may be sent live**

| Operation | action | Extra fields (besides key/action) | Response contract | Mode |
|---|---|---|---|---|
| Service list | services | none | Array of services | LIVE_READ |
| User balance | balance | none | balance, currency | LIVE_READ |
| Add default order | add | service, link, quantity; runs and interval optional | order | MOCK ONLY |
| Single order status | status | order | charge, start_count, status, remains, currency OR error | Restricted read, default off |
| Multiple order status | status | orders (comma-separated, max 100 IDs) | Object keyed by order ID; status object or error per ID | Restricted read, default off |
| Single create refill | refill | order | refill ID or error | MOCK ONLY |
| Multiple create refill | refill | orders (comma-separated, max 100 IDs) | Array of order and refill ID or nested error | MOCK ONLY |
| Single refill status | refill_status | refill | status or error | Restricted read, default off |
| Multiple refill status | refill_status | refills (comma-separated, max 100 IDs) | Array of refill and status string or nested error | Restricted read, default off |
| Create cancel (IDs batch) | cancel | orders (comma-separated, max 100 IDs) | Array of order and cancel result or nested error | MOCK ONLY |

- Default live allowlist: exactly services and balance, after free-read confirmation. Existing order/refill status only explicitly owner-authorized IDs, confirmed nonbillable and needed for reconciliation; never enumerate IDs or import other accounts' orders. Never call add/refill/cancel or unknown actions live, regardless of credential, balance or service flags. Strictly validate action plus allowable parameters before dispatch; no action injection/override. Never run vendor Playground examples that place orders. A mock transport must isolate all mutation requests.
- Catalog schema confirmed: service (ID), name, type, category, rate (numeric string), min/max (numeric strings), refill and cancel (booleans). Distinguish numeric strings from IDs; preserve decimal precision, service ID, provider association and original flags. The supplied service list has no explicit rate unit, per-service currency or guarantee days; obtain actual currency from balance, verify per-service rate unit and terms against official data before pricing, never assume USD examples mean account currency, do not infer units from quantity. No made-up guarantees. Validate malformed values, duplicate IDs, bounds, unknown service types and snapshot completeness; prevent stale/invalid price publication. The source documents no service-list paging; don't invent pagination.
- Balance returns balance (decimal string) and currency. Single status returns charge/start_count/status/remains/currency, example Partial; multiple status example includes In progress and per-ID error. Treat unknown statuses conservatively and retain original value; normalize using existing order state machine only after contract verification. Do not interpret HTTP 200 as business success; parse global and nested error variants; distinguish partial delivery from failed request. Avoid assumed refund amounts. Never equate sample USD or sample balance to real account data.
- Default add: service ID, link, quantity; optional runs and interval (minutes). Other type-specific payloads are NOT confirmed by the latest supplied Default example; retain prior documented types only after current authoritative contract check. No default assumptions for custom comments, subscriptions, etc. No live order. Create/return IDs in test fixtures only; never send example values to real provider.
- Read batch endpoints: validate up to 100 distinct authorized IDs, comma-separated field, separate order vs orders and refill vs refills; chunk >100 safely for authorized reads, de-duplicate and map partial/missing/error response by ID. Mutating batch actions ONLY tested in fixtures, no silent replay.
- Refill status examples Completed/Rejected; cancellation value 1 or per-item error; acceptance of cancel/refill is not confirmed final refund or guarantee. Reuse existing refund/ledger/reconciliation workflow, no real credit changes. Refill/cancel flags indicate feature availability, not guaranteed success. Use owner-approved catalog rules.
- Idempotency and webhook protocol are not established in supplied ADS4U docs. Do not assume Rexzy idempotency header or webhook works for ADS4U. Test local unique order constraints, ambiguous timeout reconciliation and safe retry of free reads only, never blindly retry a mutation. Apply rate limits, permission checks, central deny guard and transport spy for all 10 variants.

### 4.3 Membership and funding reference
Previously observed account dashboard:
| Level | Cumulative spend (THB) | Displayed discount |
|---|---:|---:|
| General | 0–5,000 | 0% |
| Regular | 5,001–50,000 | 0% |
| Professional | 50,001–500,000 | 5% |
| Reseller | 500,001–5,000,000 | 10% |
| Dealer | 5,000,001+ | 15% |
| Special Partner | approval | 20% |

Some tiers show 5% funding bonus; other channel promotions displayed QR +5% and Binance +10%. API key free and deposit starts THB 50 per prior official info; channel fees, stacking, tax, expiry, API discount applicability and actual account tier must be verified. Do not assume or apply any unconfirmed rebate. Never subtract a discount twice if the returned rate already includes it. Keep provider membership separate from SocialOne customer VIP. No deposits or membership changes.

## 5. Architecture and migration

Reuse existing Provider Registry / abstraction / adapters. Route by configured capability, not scattered hardcoded conditionals.

- Game, mobile, cash-card catalog: Rexzy.
- Slip verification: Rexzy test-only; PromptPay pending verified docs.
- Social Services: ADS4U.
- 24Term and 24Social: inactive, no automatic fallback.
- Keep existing markets and module structure.

Expose provider enable/disable, capability flags, credential readiness (never secret values), read-only mode, purchase guard, health, balance, sync status, last successful sync, errors, manual/scheduled sync. Reuse jobs, admin permission and audit system. Keep sync read-only and subject to rate limits. Do not start live schedules on production.

Preserve historical orders, original provider IDs, price snapshots, wallet/ledger/refund references. Do not reassign prior orders to the new providers. Prevent old workers or queued commands from routing financial transactions after migration. Preserve necessary historical read-only status capability without enabling new orders. Use reversible local migration only if essential; prefer existing schema. Never reset or migrate Aiven/production without authorization. Verify rollback by configuration without submitting any transaction; rollback must also keep real purchases blocked.

## 6. API Key setup and credentials (both providers)

### 6.1 Rexzy — owner setup based on actual account screen
At https://rexzy.app/manage/api/keys, first confirm allowed IP as in §3.6. Account UI indicates up to 10 keys. Reuse an existing correctly scoped development key if present (owner screenshot shows a prior key in the list); do not create duplicates merely for naming. Suggested name `SocialOne-Development-local`. The actual modal has these switches:

| System (actual Thai label) | Read (อ่านข้อมูล) | Paid/write permission |
|---|---|---|
| ตรวจสลิปธนาคาร | ON if free read needed | ตรวจสลิป OFF |
| เติมเกมมือถือ | ON | สั่งซื้อ OFF |
| เติมเงินมือถือ | ON | สั่งซื้อ OFF |
| บัตรเติมเงิน | ON (internal catalog only) | สั่งซื้อ OFF |

All write switches MUST be OFF before creation. Existing legacy bank-slip key is not a substitute for the new development key; do not revoke or reuse a write-capable key for this task. Copy new key privately at creation; only hash is stored by Rexzy. If lost, request separate owner authorization for key rotation, and preserve other integrations. Keep Webhook URL empty, webhook secret unused and no live slip verification. Exact documented scopes: slip:read, game_topup:read, mobile_topup:read, cash_card:read; exclude slip:verify, game_topup:order, mobile_topup:order, cash_card:order. See §3.7. Verify least privilege using owner-confirmed scopes + safe reads; no live write probe.

### 6.2 ADS4U — owner setup
Use existing account; https://ads4u.co/api and https://ads4u.co/smm-provider. Vendor documentation states key free after sign-up. The supplied API Configuration explicitly directs the member to the Account page for their API key. After login open Account (account/profile/settings menu; exact route/button name not yet confirmed), locate API Key and retrieve existing key or create one manually only if needed. Do not claim the public API Documentation or Playground displays the personal key. If menu is absent, ask owner to provide a screenshot with credentials masked. Do not regenerate/revoke an existing key merely to migrate. Do not register extra accounts or fund account. Exact member screen and scoped keys/IP allowlist availability are not confirmed; if offered choose read-only, use backend egress IP if required and document constraints; otherwise enforce read-only at backend centrally. No assumption that ADS4U key is read-only. Verify POST key+action and actual balance currency via free `balance` and catalog `services`; no paid `add`, refill, cancel or other mutations. No actual purchase even with positive balance.

### 6.3 Environment configuration — existing .env only (owner decision)

Use the existing active `.env` file(s) and environment loader in the current SocialOne project as the source of local Rexzy and ADS4U API keys. No new secret directory, API-key text files, credential vault, duplicate .env loader or mandatory _API_KEY_FILE mechanism for these providers. Existing legacy secret-file support may remain for rollback without migration. Inspect README, launch scripts, .env.example, backend and worker runtime, Compose env_file/config, dotenv precedence, .gitignore and current git status first; confirm exact active path(s) and variable names. If backend currently uses backend/.env, use that file rather than creating an unused root .env. Do not move or overwrite other secrets/settings. Preserve unrelated variables and avoid duplicates. Do not change DB credentials or connect to production.

Owner inputs both keys directly in the active existing .env (locally in their editor), never via chat or prompt. Codex reports only CONFIGURED/MISSING/INVALID or masked readiness; do not print .env contents, full env dump, key, database/password/token or secret-bearing diff. Inspect locally without emitting values; do not add secret values to generated documentation, tests, source, screenshots, telemetry, database seed or frontend/public build. Never use a key in URL/query string or process arguments. Keep restrictive filesystem permissions on local .env (0600 on Unix when appropriate, restricted ACL on Windows). Existing Backend and Worker read env values via the existing mechanism; if using Docker, use the existing env_file/environment injection only for required backend/worker; no secrets in image layers, Docker build args, Nuxt public runtime config or browser. Do not create extra files solely for keys.

Suggested configuration for existing active .env (variable names proposed; adapt to actual current schema; example is sanitized and has no real keys):

```dotenv
SOCIALONE_REXZY_ENABLED=1
SOCIALONE_REXZY_BASE_URL=https://rexzy.app/api/v1
SOCIALONE_REXZY_API_KEY=
SOCIALONE_REXZY_AUTH=bearer
SOCIALONE_REXZY_REQUESTS_PER_MINUTE=30
SOCIALONE_REXZY_REGISTERED_IP=
SOCIALONE_ADS4U_ENABLED=1
SOCIALONE_ADS4U_BASE_URL=https://ads4u.co/api/v2
SOCIALONE_ADS4U_API_KEY=
SOCIALONE_ADS4U_REQUESTS_PER_MINUTE=50
LIVE_PURCHASE_ENABLED=false
SOCIALONE_24TERM_ENABLED=0
SOCIALONE_24TERM_LIVE_ORDER_ENABLED=0
SOCIAL_API_ENABLED=0
```

Use one authoritative live purchase guard, not duplicate flags. Provider reads enabled only for owner-approved free reads, configured credentials and permitted network; no real purchase regardless of any flag/credit. No auto-run on first startup; scheduled sync initially off. Registered IP blank means not recorded, not wildcard. Actual base URLs fixed/allowlisted, TLS hostname/certificate verified, no redirects, credentials never forwarded to other hosts. ADS4U POST body key must be redacted in logs. Missing/ambiguous credentials fail closed; no old provider fallback. Do not invent provider endpoint or config name. Update .env.example with sanitized, complete variable schema and defaults (no secrets).

### 6.4 GitHub configuration and .gitignore — private remote verification gate

Owner requests important .env configuration to be available in GitHub and supplies the ignore list below. Important finding at preparation time: GitHub connector returned `Minikot88/socialone-platform` with visibility `public`, despite owner reporting a personal/private repository. This could be stale metadata or a different target remote; do not assume private. Verify actual remote URL, owner, repository identity and visibility using GitHub API/CLI or authorized repository settings before push. Personal ownership is not proof of private visibility. Do not change remote, visibility, sharing, collaborators or branch permissions automatically; do not bypass secret scanning/push protection. If public, unknown, or mismatch, hold all intended private-repo pushes and report blocker. Local implementation continues.

Version important **non-secret** environment configuration in GitHub (complete sanitized .env.example and any existing specifically selected .env/config file proven to contain configuration only, if required). Local active .env containing real Rexzy/ADS4U keys, passwords, DB DSN credentials, JWT/session/encryption keys or other secrets must stay untracked; use .env directly at runtime, no separate API-key files. Do not force-add or publish real secrets even to a private repository: history, other authorized users/apps, clones and visibility changes may expose them. If owner expects a particular .env with real keys to be committed, report the conflict and seek a separate decision after verifying the repository; do not silently stage real credentials. Do not use careless git add -A / git add -f .env. For nonsecret .env files owner explicitly needs versioned, use path-specific negation only after locally auditing every variable and confirming no secret content; do not broadly unignore all .env files. Preserve original safe template exceptions. Never overwrite locally populated .env with template or strip actual key merely to make a push pass.

Owner-supplied baseline .gitignore (preserve existing applicable rules and additional security ignores; merge, do not wholesale replace):
```gitignore
node_modules/
.pnpm-store/
.nuxt/
.output/
dist/
backend/src/generated/prisma/
coverage/
test-results/
playwright-report/
playwright/.cache/
.cache/
.vite/
.vitest-cache/
.turbo/
.local-tools/
.local-cache/
*.log
.DS_Store
*.pem
*.key
*.crt
*.cer
*.p12
*.pfx
reports/private/
__pycache__/
*.py[cod]

# Protect local environment values; retain safe examples.
.env
.env.*
!.env.example
!backend/.env.migrate.example
```

- Verify actual active .env and any environment aliases/tracked files with git check-ignore and git ls-files (paths/status only, no contents). Ignore rules do not protect files already tracked. If active .env is tracked, stop staging it, preserve local data, inspect history/secret exposure without printing values, report to owner and safely arrange untracking with approval; do not rewrite history or rotate keys automatically. If previous commits contain secrets, removal from current tree alone is not remediation; ask owner to revoke/rotate and plan history handling separately.
- Before a private push audit only intended changed/staged files and outgoing commits for secrets, preserve unrelated changes, do not include local environment values, database snapshots, certificates, debug captures or reports/private. Verify remote visibility again and branch/owner match. Use a targeted safe commit only when tests and prior project approval conditions permit; owner authorizes push of safe configuration/code to verified private repository in this revision, not real secrets, unrelated files, force-push, history rewrite or production deployment. If branch protection/remote visibility/secret scan uncertainty, report PUSH_HOLD without bypass. Repository protection documentation: https://docs.github.com/en/code-security/concepts/secret-security/command-line-push-protection.
- Keep code read-only safety default false in committed templates so fresh clones cannot place real orders. Do not disclose secret output in commit verification, terminal, logs or artifacts.

### 6.5 Owner handoff

Deliver one concise setup guide for actual local OS/runtime: exact existing .env path and variable names (no values), safe local key input, Admin controls, IP update/recovery, start/restart command, manual free balance and catalog checks, readiness status and missing prerequisites. Also report actual remote identity/visibility, which environment configuration is safe to version, .gitignore changes, local commit and push result or PUSH_HOLD with reason. If keys are missing, finish independent implementation/tests and mark live checks BLOCKED. Keep existing legacy credentials unchanged and inactive. Key creation/rotation, vendor IP changes and paid operations remain manual/out of scope. No new secret directory or API-key files for Rexzy/ADS4U.

## 7. Catalog/pricing and Finance

Sync actual catalogs and prices when authorized read-only API available. Store timestamps, source, currency/units, provider product and service mapping, normalized price/availability, last-known state. Use exact money/minor-unit/decimal conventions of the current project, especially BigInt ledger if already implemented. Verify units e.g. per 1,000 vs per unit and face value vs provider cost.

Pricing:
- Provider returned rate/cost is source of truth; effective cost only when verified.
- Separate funding fees, actual applicable provider discounts, bonus allocation and customer selling price.
- Keep existing markup, category/market pricing, admin overrides, customer VIP/promotions and order price snapshots.
- Never invent rates, assume bonuses or double-apply discounts. Stale/invalid price, disabled product, unresolved mapping or unsupported service cannot become sellable.
- Catalog sync/balance checks must not modify customer ledger, spend credit or create payment/refund.
- Reuse Finance Module, balance monitoring, immutable ledger, order cost snapshot, reconciliation, refund state machine, permissions, MFA and audit. Never mix customer wallet with provider wallet.

## 8. Existing frontend/admin changes

Use existing UI, components, design tokens, logo, responsive layout and i18n. Update affected screens only:
- Customer: game/mobile/social catalog, package selection, price, service details/conditions, cart/checkout/test mode, order/refund status.
- Admin: provider selection and state, masked credential status, API balance/health, sync, mappings, prices and markup, service approval/availability, guarantee metadata, error/monitoring and audit.
- Cash card catalog internal, no public launch; no new Marketplace.
- Make disabled operations and test mode clear. Preserve all unrelated functions and routes.

## 9. CRITICAL: no real purchases, charges or payments

Default deny on server, not merely a UI button. Use existing flag or an equivalent such as `LIVE_PURCHASE_ENABLED=false`; no duplicate flags. Fail closed when flag, environment or credential is missing/ambiguous. Enforce at central provider dispatch and all worker/retry/schedule/admin/checkout paths.

Allowed only when verified no fee/mutation:
- Read-only access/authentication, health, balance, catalog/products, choices, services, prices, existing order status/history where authorized.
- POST actions that are read-only (e.g. ADS4U services/balance), only if verified non-chargeable.

FORBIDDEN for both new AND old providers:
- New real game/mobile/social orders, cash card or gift card purchase.
- ADS4U add/refill/cancel, subscription, drip feed or other live mutations.
- Real deposits, transfers, credit adjustments, real refund or actual payment.
- Chargeable slip check, chargeable PromptPay or any paid endpoint.
- Any real purchase even when wallet has credit or owner supplies credentials.
- Automatic failover to alternate provider, real retries or replay of previously queued orders.

Do not send any live mutating request to prove the guard works; use transport spies/mocks, verify blocked before outbound dispatch. Do not modify actual provider account settings. Do not deploy to production/Aiven or write test data there. Live purchasing remains off after task completion. Separate owner approval and later acceptance are required for live transactions.

## 10. Testing

Use the existing QA stack. Local/test with clearly marked mock financial transactions. Actual free read-only API responses are required for real catalog counts/prices when access is available; never represent fixtures as live evidence. No destructive tests on production or shared remote DB.

Cover:
- Provider contracts, mapping, pagination, rate units and currency. Cover the 24 method/path Rexzy contract inventory (§3.7), per-system scope, shared wallet deduplication, example inconsistencies, fee_per_slip, and privacy-restricted history/PIN redaction. Cover all 10 ADS4U operation variants (§4.2), form encoding, 100-ID limits, nested errors, partial delivery, decimal strings, currency/unit validation, unknown actions, and mutation dispatch blocked before transport.
- Catalog sync, updated prices, discontinued/invalid items, collisions, admin overrides.
- Balance reads, invalid keys, rate limits, timeout and errors. Dynamic IP and credential setup/secret redaction tests from §§3.6 and 6, including owner-only controls and container secret paths where applicable.
- Simulated order success/failure/pending, insufficient balance, duplicate submissions, timeout and safe retry, partial delivery, cancel/refill, refunds/reconciliation.
- Webhook validation/replay (mock), local authorization and permission denial.
- Ledger invariants, no duplicate debit/refund, no charge on sync.
- Purchase guard for all provider adapters and execution paths; prove zero real outbound mutation.
- Legacy routing disabled; historical data compatibility.
- Regression, typecheck, lint, build, unit/integration/contract tests, affected browser flows/responsive UI and git diff --check.

Use result labels LIVE_READ, MOCK_TRANSACTION, NOT_VERIFIED, BLOCKED, FAIL, PASS with evidence. A mock pass does not establish provider live behavior. Do not run real purchases just to complete acceptance.

## 11. Deliverables and acceptance

Update the existing canonical Master Plan and relevant Provider/Finance docs, not a competing new master. Keep IDs, history and approved constraints. Include a short setup guide, provider contract sources and security/rollback notes in existing docs structure.

Provide summary:
| Provider | Function | Mode | Status | Evidence/Blocker |
|---|---|---|---|---|

Report actual read-only catalog counts by provider and service type (games, packages, mobile choices, cards, social categories, services); include currency, account-level cost evidence, sync timestamp and missing metadata. Do not use prior public or member UI counts as live API results.

Acceptance:
- Rexzy and ADS4U configured and selected for assigned capabilities.
- 24Term/24Social inactive for new orders and active sync; history preserved.
- Real read-only catalog/balance confirmed when credentials/network/docs available; otherwise blocked explicitly, no fabrication.
- Rexzy Dynamic IP handling implemented and verified with mocked mismatch/recovery; actual account IP match and permitted free reads only if available. Owner can change IP manually without code changes; ADS4U stays independent.
- Both provider keys loaded directly through the confirmed existing local .env, or explicitly BLOCKED; no extra API-key files, masked readiness, no leaked keys, no vendor setting changes.
- Safe environment configuration versioned only after remote private verification, staged/outgoing secret audit and appropriate branch approval; otherwise PUSH_HOLD. Active .env containing real credentials remains local.
- All billable actual requests disabled and zero executed.
- Existing system preserved; mock/test financial lifecycle and regression verified locally.
- No production deployment and no unauthorized remote database changes.
- Document outstanding Rexzy partner/VAT/min deposit and ADS4U API discount applicability/bonus/channel fees as NOT_VERIFIED until vendor/account evidence is received.
- List changed files, tests, local commit/push status, remaining blockers and owner actions. Push only safe changes to the verified private repository under §6.4; no deploy, live order, real spending or unauthorized remote changes.

Proceed in the existing project. Keep scope practical and maintainable.
