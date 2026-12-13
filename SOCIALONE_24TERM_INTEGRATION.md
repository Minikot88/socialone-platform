# SocialOne — 24term Game Top-up Integration Addendum

Revision: 1.0 | Date: 2026-12-09

## 1. Instruction and scope

เอกสารนี้เป็นข้อกำหนดเพิ่มเติมจาก SOCIALONE_MASTER_V3.md สำหรับเพิ่มระบบเติมเกมลงใน SocialOne เดิม ไม่ใช่โครงการใหม่ ให้ดำเนินงานจริงในโหมดปกติและรายงานผลเมื่อสิ้นสุดรอบ

- Workspace: `D:\git\socialone-platform`
- Existing master: `D:\git\social-panel-local-v0.1\social-panel-local\SOCIALONE_MASTER_V3.md`
- Local: `http://127.0.0.1:8000/`
- Reference: https://24term.in.th/developer#quickstart
- Full reference: https://24term.in.th/developer และ https://24term.in.th/en/developer/
- Game provider: 24term, base URL `https://24term.in.th`
- Existing social provider: 24Social (คงไว้เฉพาะบริการที่ได้รับอนุญาต; ไม่เปิดหรือเพิ่มการสร้าง engagement เทียมจริง)
- Design: Electric Blue + Cyber Gaming Accent ตามแนวทางที่เจ้าของเลือก
- Environment: Windows, PowerShell 5.1, Python/SQLite และ stack เดิม; ไม่ deploy ไม่ซื้อ domain ไม่แตะระบบงานอื่น
- ใช้ skill `$engineer-server` เฉพาะส่วนที่เกี่ยวข้องหากมีอยู่จริง

รักษาโครงสร้างและฟังก์ชันเดิม ไม่ rewrite หรือย้ายข้อมูลโดยไม่มีเหตุผล ตรวจสถานะปัจจุบันก่อน เพราะ 19/28 เป็นรายงานเก่าไม่ใช่สถานะสด ห้ามสมมติว่าความคืบหน้าปัจจุบันยังเท่าเดิม

## 2. Reference verification and preflight

1. อ่าน Master V3, PROJECT_STATUS.md, TASK_REGISTER.md, API_INTEGRATION.md, TEST_REPORT.md และ UI/theme documentation ปัจจุบัน
2. ตรวจ Git status, architecture, existing provider interfaces, routes, wallet ledger, database schema, scheduler และ tests
3. สำรอง SQLite อย่างสอดคล้องกันด้วย SQLite backup API หรือหยุดการเขียนที่เกี่ยวข้องอย่างปลอดภัย; เก็บต้นฉบับและตรวจ integrity
4. รัน baseline tests และบันทึกผลจริงก่อนแก้ไข
5. เปิดหน้า developer ของ 24term และตรวจเอกสารฉบับเต็มที่แสดงด้วย JavaScript ผ่าน browser ที่รองรับและได้รับอนุญาต; ตรวจ Postman collection หากผู้ให้บริการเผยแพร่และเข้าถึงได้
6. เก็บ API contract inventory, source URL, section, วันที่ตรวจ, endpoint, schema, error และข้อจำกัด โดยสรุปด้วยข้อความของเราเอง ไม่คัดลอกทั้งหน้า
7. ตรวจข้อมูลที่ไม่ตรงกันและถามผู้ให้บริการผ่านช่องทางทางการเมื่อจำเป็น; อย่าคาดเดา field, endpoint, rate limit หรือความสามารถที่ไม่ได้รับการยืนยัน
8. ศึกษา UX การเลือกเกมและแพ็กเกจบนเว็บจริงแบบ read-only โดยใช้เฉพาะหน้าและข้อมูลที่มีสิทธิ์เข้าถึง ไม่ส่งธุรกรรม ไม่ดึง session หรือ credential ไม่คัดลอก source code/asset ที่ไม่มีสิทธิ์

## 3. API contract checklist

ตารางนี้เป็นรายการอ้างอิงเชิงเทคนิคจากเอกสาร Developer; ตรวจเวอร์ชันล่าสุดก่อนเขียน adapter และใช้ fixtures ของเราเองในการทดสอบ

| Method | Path | Use |
|---|---|---|
| GET | `/api/v1/products` | Catalog |
| GET | `/api/v1/products/detail?product_code=...` | Packages |
| POST | `/api/v1/topup` | Authorized game purchase |
| GET | `/api/v1/order/{id}` | Order state |
| GET | `/api/v1/balance` | Provider funds |
| POST | `/api/v2` | Optional compatibility |
| GET | `/products` | Legacy, not primary |
| GET | `/products/detail` | Legacy, verify query separately |

v1 auth: `X-API-Key` (preferred) or `Authorization: Bearer ...`; server-only. v2 form body: `key`, `action`. v1 envelope keys: `success`, `code`, `message`, `statusCode`, `data`. v2 errors expose `error`. Legacy envelope differs. Do not log keys or raw headers. Verify status and JSON schema together; never trust message alone.

### 3.1 Data mapping

Catalog identity: `product_code` (string, preserve leading zero/alphanumeric). Product details: `product`, `product_detail`; observed product fields `name`, `description`, `image`, `product_type`; package fields `package_id`, `name`, `price`. Do not assume all products or package fields have identical types. `price` is THB provider cost, not retail price. Balance: `balance`, `currency`.

Top-up fields: `product_code`, `package_id`, `uid`, `reference`. Documented UID limit 50 ASCII characters; reference limit 100 with allowed pattern `[A-Za-z0-9_.:-]`. Package identifier numeric per documentation; product identifiers may be alphanumeric in catalog despite numeric wording in topup table — verify actual support without spending on probes. Preserve IDs as strings internally. Never strip leading zeros from UID. Verify per-game requirements, do not invent server/zone fields or player name verification. Use synthetic IDs in automated tests only.

Order fields to map when present: `id`, `order_id`, `status`, `product_code`, `package_id`, `uid`, `price`, `game_name`, `package_name`, `reference`, `failure_reason`, `refunded`, `created_at`. Verify type/nullability and treat absent/unknown fields safely. Keep both local and provider IDs with provider namespace.

### 3.2 v2 compatibility

Documented actions: `services`, `add`, `status` (single and multiple), `balance`. Multi status up to 100 IDs. Confirm exact request/response shape from live documentation before tests. Each package maps to one `service` ID with `type=Package`, `min=max=1`; `link` represents a player UID, not a URL. Status vocabulary: Pending, In progress, Processing, Completed, Canceled. No Partial fulfillment. Refill/refill_status/cancel are unsupported; do not expose them for real game orders. Use v1 for live game checkout; v2 optional read-only compatibility and fixture-based tests, do not fall back to v2 to resubmit a v1 purchase. No evidence of v2 idempotency equivalent.

### 3.3 Known provider errors and fixture cases

| Code | HTTP |
|---|---:|
| VALIDATION_ERROR | 400 |
| PROVIDER_NOT_SUPPORTED | 400 |
| UNAUTHORIZED | 401 |
| INSUFFICIENT_BALANCE | 402 |
| DEBIT_FAILED | 402 |
| PRODUCT_NOT_FOUND | 404 |
| PACKAGE_NOT_FOUND | 404 |
| ORDER_NOT_FOUND | 404 |
| NOT_FOUND | 404 |
| DUPLICATE_REFERENCE | 409 |
| TOPUP_REJECTED | 422 |
| PAYLOAD_TOO_LARGE | 413 |
| RATE_LIMITED | 429 |
| INTERNAL_ERROR | 500 |
| TOPUP_ERROR | 502 |
| PROVIDER_UNAVAILABLE | 503 |

Validate these against official documentation. Treat unknown errors/transport ambiguity as reconciliation cases rather than creating new orders. `TOPUP_ERROR` can leave an order charged (`paid`); hold and poll existing ID, do not submit again. `DUPLICATE_REFERENCE` returns prior order; reconcile rather than charge twice. `TOPUP_REJECTED`/confirmed `canceled` may indicate provider refund, verify before local ledger settlement. Keep provider errors distinct from application errors. Do not expose sensitive upstream payloads to customers.

### 3.4 Known constraints and unresolved documentation

- Detailed docs: 1200 requests/minute per key and IP; overview: 60/minute per key. Use conservative configurable 60/minute total initially, lower if appropriate; no live rate-limit stress tests. Legacy `/products`: 50/minute per IP in detailed docs. All keys of one account share provider funds.
- Catalog prices cached by upstream around 10 minutes; plan daily sync plus price freshness check before authorization; do not assume a quote locks provider price.
- Recommended status checks 10–30 sec for 10 minutes (upstream sync ~5 min); implement bounded polling/backoff, then mark pending review rather than failure/refund.
- Documented request timeout recommendation >=30 sec; separate connection timeout; bounded overall retry policy. No blind retries of ambiguous financial requests; preserve the same reference when permitted by confirmed contract.
- Cashcard not supported by reseller API. No assumed UID lookup, server list, arbitrary order listing, reference lookup endpoint, refund/cancel endpoint, public webhook, or sandbox. Mark these as NOT_DOCUMENTED/NOT_VERIFIED and do not build live integrations for them without documentation.
- Actual catalog, funds, supported games, prices and responses require owner's API key; no example price is an actual quote.

## 4. Provider architecture and configuration

Extend existing provider abstraction; add `24term` v1 adapter and optional v2 compatibility adapter, plus a mock game adapter. Do not unify game package IDs with 24Social service IDs without provider namespaces. Capability flags for list, detail, balance, submit, status, refund reconciliation, cancel, refill, multi-status, and supported input fields. Disable unsupported operations in backend as well as UI.

Suggested configuration (adapt names to conventions already in project):
- `SOCIALONE_24TERM_API_KEY` (secret, only environment/approved local secret store; blank in .env.example)
- `SOCIALONE_24TERM_ENABLED=false` by default until owner configures
- `SOCIALONE_24TERM_LIVE_ORDER_ENABLED=false`
- `SOCIALONE_24TERM_REQUESTS_PER_MINUTE=60`
- `SOCIALONE_24TERM_ORDER_TIMEOUT_SECONDS=30` (or longer)
- Per-order owner approval and bounded spending policy; no spending allowance implied by this file.

TLS and hostname verification mandatory; only approved HTTPS provider host, no uncontrolled redirects. Parse JSON robustly, redact secrets/UID in logs, set bounded retries and rate limit, fail closed on auth error. Add health/status, last success, last error, currency, latency and sync counters. Read-only network integration may be enabled explicitly by owner after key is provided. Never extract key from browser or ask for it in chat. Use secure PowerShell prompt if documenting setup; do not echo key, store in command history, or commit.

## 5. Catalog and data synchronization

Build game catalog from authenticated real provider API, not hardcoded popular games. Import all available authorized games and packages, preserving provider identity, names, descriptions, image URL, cost, currency, product type, package availability, source timestamp, last checked and validation status. Catalog images from approved provider/CDN only when permitted; otherwise own placeholder. No fetching arbitrary user URLs. Escape/sanitize descriptions and never execute provider HTML. Stage imports, validate schema, upsert atomically, record sync history and errors, avoid duplicates. Missing items become unavailable only after confirmed complete successful sync; never delete historic order mappings. Handle pagination only if documented. Preserve a last-known-good catalog on sync failure and mark stale. Imported services initially unpublished until reviewed; do not publish unsupported products. Support search, filters, status and manual refresh; optional bounded scheduled sync daily with stale data indications. No mass external requests on every customer page load.

## 6. Customer game portal — functional requirements

Create new Thai menu group `เติมเกม` without breaking existing menu/routes. Integrate with common sidebar, top bar, account, wallet and support. Pages:
- Game catalog: all available approved games, search, category if actual metadata permits, cards with image/name and availability, optional owner-managed featured games (not fabricated popularity), loading/error/empty states.
- Game detail: title, image, description, approved package list and retail price, instructions, supported inputs; no invented provider fields.
- Checkout: select game/package, enter player UID, review exact UID/game/package/retail total, display Test Wallet and explicit mode; validate server-side, prevent duplicate submission, show clear result and internal order number.
- History: all own game orders, filter by date/status/game, detail, status timeline, provider reference where appropriate, failure/refund messages; no other customers' data.
- Support: link ticket to order, show help for pending review or incorrect UID. Do not present game order cancellation/refill as available.
- Keep existing social service catalog and orders distinct. Add dashboard service groups and counts from actual local records. Do not claim real traffic, real sales, user count or guaranteed game delivery.

## 7. Theme and UI

Retain latest approved Electric Blue base + restrained Cyber Gaming accents. Reference mockup tokens: sidebar #142C50, primary #2563EB, deep #1565C0, background #F0F5FC, cards #FFFFFF, accents #7C3AED and #22D3EE. Reuse actual project tokens if already approved; consolidate rather than override. Approximately 60% neutral/light, 30% blue, 7% purple, 3% cyan as visual guidance. Use accent on game banners and featured sections only; clear price, accessible contrast, visible focus, responsive game grid, package selection, no fake urgency or promotional claims. Add game menu to existing layout; avoid full redesign or changes to existing core flows. Use original brand/art assets or properly licensed images.

## 8. Admin portal

Extend existing Admin RBAC with explicit permissions for game catalog import, service review/publish, pricing, order view, wallet adjustments, provider config, live order approval and reconciliation. Create provider page for 24term including masked key status, mode, balance, connection test, sync log and available products/packages count. Manage games, categories if supported, package mapping, active/draft/retired, cost, retail price, fixed/percentage markup, membership discounts, effective time and price history. Provide audit log, order search and review queue, discrepancy report, provider debit/refund reconciliation, low funds warning and stale price status. Sensitive provider balance/cost available only to authorized admins. No real key returned by API. Reuse support and backup modules.

## 9. Data model and accounting

Adapt existing SQLite schema via transactional migrations (no destructive rewrite). Suggested entities or equivalent existing tables:
- providers / provider_capabilities / provider_sync_runs
- game_products / game_packages / provider_product_mapping / price_history
- orders (service kind GAME or SOCIAL, provider namespace, mode, user, local ID, reference, provider order ID, status, timestamps)
- game_order_details (immutable package/game and price snapshot, UID, currency)
- order_events / provider_reconciliation / live_approval_records
- wallet_transactions / provider_cost_ledger / audit_logs

Unique constraints on provider + product/package mapping, provider/account + reference, and ledger idempotency keys. Use Decimal or integer minor units for money. Separate retail test credits, estimated provider cost, actual provider debit/refund and demo revenue. Never report demo revenue as real revenue/profit. Keep historic snapshots even when prices change. Use reserve/capture/release or equivalent atomic ledger semantics; duplicate submission, callbacks, retries and restarts must not double debit/refund. Verify migration integrity and foreign keys.

## 10. Operation modes and real game purchase boundary

- MOCK: synthetic catalog or approved real catalog snapshot; test wallet, no external mutation.
- LIVE_READ_ONLY: real catalog, packages, balance and authorized existing order status; test wallet stays simulated.
- CONTROLLED_LIVE_GAME_TEST: implement legitimate game purchase integration for a player UID explicitly authorized by owner. Admin-only, disabled by default, separate from customer test checkout, require per-order confirmation specifying game/package/UID, actual cost and maximum approved spend; do not send a real transaction from this instruction. No live bulk/automatic orders from test wallet. No live payment/top-up of SocialOne itself. If no sandbox or spend guarantee is available, show uncertainty and keep disabled when budget cannot be bounded. Do not auto-enable based on key presence.

Before any later separately approved purchase, revalidate availability, fresh price, currency, funds and authorization; stop if price or inputs changed or if funds insufficient. Store intent and unique reference durably before dispatch. Never create a new reference automatically after timeout/unknown result; hold for reconciliation. If status is paid/pending, do not reorder. If prior order definitely canceled/refunded, require new explicit authorization for any new purchase. Verify status and debit/refund separately; no manual fake provider status. Do not expose real order button to demo customers. For 24Social, do not activate unauthorized artificial-engagement fulfillment.

## 11. State handling and reconciliation

Map documented v1 `paid`, `pending`, `success`, `canceled` to explicit internal states without losing upstream value; distinguish draft/awaiting approval/submission unknown/pending review. Do not treat accepted/pending as delivered. A timeout after submission does not prove failure. Durable bounded scheduler polls existing provider IDs only; exponential backoff on 429/network errors, pause on 401, restart safely without resubmitting. No undocumented lookup endpoint. If no provider ID is available and outcome uncertain, hold and review with provider support using reference rather than issuing a new order. Confirm provider refund before marking actual refund; release local test reservation exactly once after authoritative terminal evidence. Preserve separate mock and real histories.

## 12. Tests and verification

Run baseline and updated suites. Test using local fixtures/sandbox if officially available and authorized; no real debit tests in this round. Include:
- contract: every documented v1 endpoint, optional v2 parser/actions, all known error codes above, missing/unknown fields, malformed JSON, incorrect type, auth failure, currency mismatch, timeout, 429 backoff, price change, unavailable service, duplicate reference, `paid` ambiguity, `pending` to `success` or `canceled`, null/missing IDs, refund reconciliation;
- catalog: import, sync twice, changed price, removed item, failed/partial sync, empty catalog, approved image handling, no unapproved publishing;
- game checkout: string IDs and leading zeros, valid/invalid UID, package mapping, stale quote, insufficient test credits, duplicate confirmation, mode segregation, blocked live order without approval, unauthorized admin, maximum spend guard;
- ledger: concurrent requests, failure after local reserve, provider success followed by process crash, restart recovery, duplicate status, single refund, test vs real funds, SQLite quick_check and FK check;
- UI/E2E: dashboard, game grid/search, game detail, package selection, UID form, review, test checkout, order history, ticket, admin sync/pricing/approval/review; customer/admin isolation, 7 viewports per V3 (1920x1080, 1440x900, 1366x768, 1024x768, 768x1024, 390x844, 360x800), accessibility and theme consistency;
- security: local-only authentication/RBAC, CSRF, output escaping, SQL parameterization, no secret in browser/log/git, provider endpoint allowlist, SSRF protections, no key extraction;
- regression: existing SocialOne customer/admin pages, wallet, 24Social read-only integration, startup, backup and previous tests.

Live verification only when key and read-only enablement are provided: products, detail, balance and status of an owner-authorized existing order if available. No real order or fake evidence. Record actual counts and response schema with redaction. API and browser untested items remain NOT_VERIFIED. Never probe vendor security or test rate limits on their live service.

## 13. Implementation sequence and task register

Use current task register; add justified new tasks without overwriting existing IDs or inflating progress. Suggested grouping (choose free IDs):
- GAME-REF: source verification and feature inventory
- GAME-API: provider adapters, credentials, contract fixtures, balance and status
- GAME-CAT: games/packages import, pricing and sync
- GAME-DB: migration and identity mapping
- GAME-UI: game catalog/detail/checkout/history, theme consistency
- GAME-ADM: provider administration, pricing, review and permissions
- GAME-FIN: test wallet/ledger and actual cost reconciliation
- GAME-ORD: mock checkout, controlled legitimate live path, approval and recovery
- GAME-SEC: secret handling, authorization and local security
- GAME-TST: unit/integration/E2E/negative/regression and read-only verification
- GAME-DOC: docs and local acceptance

Dependencies: preflight -> contract/DB -> adapter/catalog -> UI/Admin -> ledger/order flow -> integration/E2E -> documentation and acceptance. Work that is independent of missing credentials may continue. Do not repeat unchanged tests merely to simulate progress. Maintain original V3 obligations; document newly added requirements and distinguish outstanding reference parity from game integration.

## 14. Documentation and acceptance

Save this addendum in active project root, update links in current master/REQUIREMENTS.md without deleting original requirements. Create `24TERM_API_INTEGRATION.md`, `GAME_TOPUP_REQUIREMENTS.md` and fixtures/test documentation as appropriate; update ARCHITECTURE.md, DATABASE_SCHEMA.md, API_INTEGRATION.md, SECURITY.md, README.md, LOCAL_SETUP.md, PROJECT_STATUS.md, TASK_REGISTER.md, TEST_REPORT.md, BROWSER_TEST_REPORT.md, ROADMAP.md, CHANGELOG.md, .env.example and .gitignore. Record actual decisions and unresolved limitations. Provide a single PowerShell 5.1 command block for local startup/health/browser and separate safe secret-entry instructions as needed. Bind only 127.0.0.1. No OS security bypass for 0x8007000F; use supported authorization or report blocker.

Local acceptance requires actual game page navigation, catalog/price mapping, mock checkout and history, correct ledger, provider segregation, RBAC, security and regression evidence. Live read-only status remains separately reported. Real live purchase acceptance and production readiness remain HOLD until explicit later authorization, evidence and review. No full redesign or deployment. Do not fabricate result counts.

## 15. Mandatory final report

Report before/after actual task counts and progress, source sections reviewed and discrepancies, endpoints implemented/tested, real catalog counts and currency (if verified), import/sync result, files/migrations, actual game pages, mode and approval gates, test-wallet result, provider cost/refund reconciliation, security and UI/browser evidence, baseline/regression counts, actual provider spend (must be zero for this round), defects fixed/remaining, blockers and required owner actions. Report Local Acceptance, Live Read-Only Verification, Live Game Purchase Verification, and Production Readiness separately. Use DONE/PARTIAL/TODO/BLOCKED/NOT_VERIFIED/FAILED/OUT_OF_SCOPE with evidence. Do not report PASS without evidence. Start implementing in current workspace; stop at unapproved spending boundary and record checkpoint.

## Sources and evidence limitations

Official developer documentation checked 2026-12-09:
- https://24term.in.th/developer#quickstart
- https://24term.in.th/developer
- https://24term.in.th/en/developer/

The direct browser fetch exposed a shorter JavaScript fallback; indexed full developer text provided API v1/v2 and error/state documentation. Rate-limit wording differs between the two. Actual authenticated API responses, live catalog, real wallet and sandbox/webhook availability have not been tested. This addendum is an independent implementation specification, not a copy of the provider's full documentation or a claim of completed development.

## Complete 24TERM Addendum — 9 ธ.ค. 2569

ตรวจ Developer ทั้งหน้าและเทียบข้อกำหนดใหม่กับ [API Reference](24TERM_API_REFERENCE.md). ขอบเขต Local รวม v1 read, v2 compatibility read, Legacy preview, v1/v2 purchase contracts, Sync เต็มและรายเกม, Scheduled Sync, รูปที่ Owner ตรวจสิทธิ์, pricing, Test Wallet, receipt, notifications, Admin Audit, polling และกระทบยอด. Runtime อนุญาตการอ่าน 10 จาก 12 กรณี และมี Local contract fixtures ครบ 12 จาก 12 กรณีตามวิธีนับใน [Coverage Matrix](24TERM_API_COVERAGE_MATRIX.md).

ยืนยันราคาเท่าที่ Provider เปิดเผยและตรวจยอดก่อนบันทึก held approval. Controlled Live Purchase ยังคง DISABLED. เอกสารปัจจุบันไม่ได้ระบุการล็อกต้นทุนหรือเพดานตัดจริง. Local tests ผ่าน 42/42. Live Read-Only ยัง NOT_VERIFIED และ Local Acceptance HOLD ตาม [รายงาน Complete 24TERM](24TERM_TEST_REPORT.md).
