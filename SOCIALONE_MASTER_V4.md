# SocialOne Master V4

## Project status

### Windows Phase 09 continuation

- `main` reconciles the Mac canonical source at `c388601` with the previous Windows history at `e9995dc`. The reconciliation commit uses the canonical tree and preserves the Windows backup tag. The useful Windows legal-route behavior was adapted to the canonical published-content API.
- Windows local checks compiled the backend, validated and generated Prisma offline, and verified refund-policy SSR, unpublished-policy `noindex`, unknown-policy HTTP 404 and horizontal layout at 17 widths in Chromium. BYShop staging now rejects inconsistent detail/category reads and treats unknown stock states and test ID 100 as unavailable. History summaries select only order ID, price and time.
- Backend Vitest passed 121 tests and frontend Vitest passed 9 tests on Windows. Type checks and the local Nuxt build passed. The Windows Rexzy launcher failed closed as expected with no SSH identity or SOCKS listener. Four Playwright checks passed on the local Nuxt build without a backend, including the 110 V49 route surfaces, status recovery controls, authentication forms, and responsive navigation, theme and search. Live-backed E2E execution is pending environment recovery.
- The Windows runtime and migration environment files, Aiven CA, original encryption keys, provider keys and Linode identity/host pin were unavailable during preflight. Current Aiven migration history and schema drift, live provider reads, BYShop import, full V49 actions, authenticated admin CRUD and visual acceptance are pending. Historical Mac evidence does not certify the Windows runtime.

- Requirements approved: product requirements and V49 screen/action inventories are preserved under `references/requirements/`; provider and security requirements are preserved under `references/`.
- Architecture approved: Nuxt 4 + Vue 3 + TypeScript frontend; NestJS + Fastify + TypeScript backend; Prisma ORM and Prisma Migrate; PostgreSQL; Redis/BullMQ; approved infrastructure direction and 29 business domain boundaries.
- Repository foundation: Nuxt 4/Vue 3 frontend, NestJS/Fastify API and worker entry points, Prisma 7 tooling, shared workspace packages, and loopback smoke-test setup in the canonical root. Phase 06A Catalog/Pricing, 06B Game Top-up, 06C Social Media Services, 06D Digital Service Modules, 06E Marketplace, 06F Activities/Promotions, 06G Finance, 06H Commerce, 06I Notifications/Support/Reviews and 06J Admin/Reports have backend implementations; runtime and business acceptance remain incomplete where noted in API contracts.
- Canonical workspace is `D:\git\socialone-platform` on `main`. Windows uses native Node.js and pnpm with Aiven PostgreSQL `socialone_db` as the approved development database. The Windows reconciliation retained `backup/windows-e9995dc` and adopted the source tree from `c388601`.
- Database status: **AIVEN_DATABASE_MIGRATION_COMPLETE** and **DATABASE_STRUCTURE_VERIFIED**; NestJS `/health/database` passed against Aiven using the owner-approved Development-only `masteradmin` exception.
- Testing status: backend and frontend typecheck, ESLint and production builds pass using the installed toolchain. Backend Vitest passes 109 tests across 34 files and frontend Vitest passes 3 tests across 2 files. Native NestJS and Nuxt production builds were exercised together against Aiven; `/v1/health` and `/v1/health/database` returned HTTP 200. Playwright covers targeted public/protected/read-only browser flows and an SSR route matrix for all 110 canonical V49 screen IDs. These results prove implementation surfaces and selected read-only behavior, not production, authenticated admin mutations, PostgreSQL transaction/concurrency, provider purchase, visual-fidelity, accessibility or complete Action Inventory acceptance.
- Production readiness: **NOT_READY**. Aiven is authorized for development database work only. Provider read-only balance/catalog verification is authorized and recorded; all provider transactions and application deployment remain disabled.
- Rexzy static-egress integration: **IMPLEMENTED; TUNNEL RECOVERY BLOCKED ON LOCAL KEY UNLOCK**. The approved Mac SOCKS5 tunnel was verified at the provider edge; Rexzy read authentication, balance and all three catalog systems succeeded over the tunnel. The Aiven catalog sync completed at `2026-12-25T04:19:21.336Z` with 73 products/869 choices, 863 positive THB cost rows refreshed and six zero-value choices unavailable. Idempotency replay created no duplicates. A stopped-tunnel runtime call returned `proxy_unavailable`, proving fail-closed behavior and no direct fallback. The tunnel is currently stopped; restarting needs the encrypted SSH key loaded through the owner's local macOS Keychain prompt. No paid call, order, purchase, publication or retail-price write occurred. ADS4U remains direct and internal-only; its 4,488-service/560-category snapshot was reconciled by provider service ID: zero added, six removed, 47 changed and 4,441 unchanged. The six missing records remain as `unavailable`, leaving 4,488 staged and six unavailable records without public mappings or prices. Aiven's latest reported backup was `2026-12-24T10:26:13.310593Z` (restore not tested); its IP filter includes `0.0.0.0/0` and `::/0`, observed without change.
- Phase 06 status: 06A–06J implementation is present. Review reporting migration `20261224120000_support_review_reports` is applied to Aiven; the table has its approved PK, 3 CHECK constraints, 3 FKs, 1 unique and 3 non-unique indexes. The database now has 17 application schemas and 131 business tables. Fourteen THB logical ledger accounts (7 test and 7 live) are provisioned; no wallet balance or ledger transaction was created. PostgreSQL transaction/concurrency and financial business acceptance remain NOT_RUN.
- Phase 07 status: provider registry and two development read-only accounts are provisioned; credentials remain in ignored local environment only. The last complete Rexzy snapshot (2026-12-24 18:00:39 UTC) contains 73 products and 869 choices: 863 positive package identities and six unavailable zero-amount choices. Owner-authorized Phase 09 provisioning created seven disabled markets, Thai locale and Thailand country references, and the package unit, reusing the existing THB currency. It created 73 unpublished canonical Rexzy products, 863 inactive canonical variants and 863 pending/inactive mappings. Six zero-amount choices remain only in provider staging because the existing canonical schema requires positive quantity. Mobile phone input references are stored as draft schemas. No category or brand links were fabricated because the payload has no verified category/brand identity. No retail price was set, no market is enabled, and no product is published. ADS4U remains internal-only with 4,488 staged services and six unavailable records after reconciliation against the current 560-category snapshot; no ADS4U mapping or public record was created. Provider sync remains read-only and LIVE_PURCHASE_ENABLED=false.
- Phase 08 status: **PARTIAL**. Backend static checks, unit/contract suite and actual Aiven-connected NestJS route smoke passed. At Phase 08 closeout the V49 inventory remained only a requirements reference; Phase 09 has since run the 110-ID implementation-surface matrix, but full screen/action business acceptance is still incomplete. Financial business acceptance and PostgreSQL concurrency/transaction acceptance remain **NOT_RUN**; provider, SMTP/R2 and Redis-dependent runtime workflows remain **BLOCKED/DEFERRED** as detailed in API and operations docs.
- Backend Phase 05 implementation now covers versioned API foundations, validated request contracts, request/correlation IDs, exception redaction, CSRF and bounded in-process rate checks; username/email login, Argon2id registration and password recovery/reset; verified-email gating, remember-me sessions, logout/revocation, TOTP MFA and single-use recovery codes; permission guards, owner protection, one-time owner bootstrap, admin user/role/permission/invitation APIs; current-user profile/preferences/address/consent/session/deletion APIs; audit writers; system settings/feature flags; and master-data CRUD with public reads, permission-gated writes, inactive/archive behavior and FK dependency checks.
- Phase 05 runtime acceptance is separate from implementation: SMTP is **NOT_CONFIGURED** until valid SMTP environment settings are supplied. Aiven-connected auth/user/admin CRUD tests were not run and no new test data was created. Passkeys are **BLOCKED** because `identity.mfa_methods` has credential ID and public key columns but no signature counter, transport list, device type or backup state; a focused future migration is required. Google and Facebook authentication are **DEFERRED_POST_PRODUCTION_ACCEPTANCE**, flags default false, and no OAuth routes exist.
- MFA encryption key is stored only in ignored `backend/.env` with mode `0600`; the key value is not recorded here or in Git. Back it up to the approved secret store before relying on enrolled TOTP accounts. Key rotation is prepared through `MFA_ENCRYPTION_KEY_PREVIOUS` and the explicit `backend/scripts/rotate-mfa-key.ts --apply` path; rotation was not run.
- Phase 06A Catalog/Pricing implementation is complete locally: public product/market/detail/input-requirement/availability/search APIs; market create/update; product CRUD via archive, variants, category/image/tag links, price and price history; effective pricing and protected percentage/fixed pricing rule management/preview; versioned input schemas and validation; inventory adjustments/history. Admin permissions are `catalog.manage`, `catalog.pricing.manage`, and `catalog.inventory.manage`. No Aiven rows or runtime API acceptance were performed and no provider pricing integration is claimed.
- Phase 06B Game Top-up implementation adds guest game list/search/featured/detail/categories/servers/packages/availability/input validation and protected game/server/package management using the existing `game` schema and Catalog/Pricing services. External game/package identity and capability contracts, protected provider mapping management, and capability inspection are ready for future provider use. No live provider calls, top-up submission, wallet/checkout work or schema changes are included. The Local API no-response issue was fixed by making the Fastify request-context hook async. Aiven-backed `/health/database`, public game list/featured/category queries and Swagger JSON returned HTTP 200 on 2026-12-24 using verify-full TLS and pool size 3; no test records were created.
- Phase 06C Social Media Services implementation adds guest platform/category/service search and detail reads, availability, dynamic input requirements/validation, target URL validation, quantity bounds/step checks, and exact integer price preview using the configured provider price basis and selected currency. Protected admin endpoints manage services/variants, category links, price history, publish state, pause/resume and provider mapping readiness/status. It reuses Catalog/Pricing, shared dynamic input configuration, `social.service_details`, `social.variant_details`, and existing Integration mapping tables; no schema change or migration is included. Public responses omit provider cost, credentials and raw constraints, and social account passwords are rejected as input configuration. Provider mapping readiness is contract-only: no live provider calls, orders, wallet debits or payment actions are implemented. Read-only runtime acceptance passed on 2026-12-24: `/v1/health`, `/v1/health/database`, Social platforms/categories/service list and Swagger JSON returned HTTP 200; protected admin GET returned HTTP 401. The Aiven Social catalog is empty (0 services/platforms/categories), so this is connectivity/route acceptance, not full business acceptance. The API process was stopped after checks.
- Phase 06D Digital Services implementation adds public Membership, Mobile Top-up and Prepaid catalogs, search/filter/sort/page, details, brands/networks/categories, availability, input validation and retail price reads; protected product/variant/category/price/admin inventory endpoints; and distinct Affiliate Offer browse/admin APIs using existing marketplace tables. It reuses `digital.membership_details`, `digital.mobile_details`, `digital.prepaid_details`, `digital.delivery_codes`, catalog/master/integration/marketplace/audit tables, with no schema change. Mobile numbers remain strings and rely on network-specific variant input patterns. Prepaid and code-delivery Membership stock is encrypted with AES-256-GCM using random nonces; a separately derived HMAC fingerprint is stored in the existing inventory reference field for duplicate detection. No plaintext code is returned, logged or audited. `DIGITAL_DELIVERY_ENCRYPTION_KEY` is now configured locally and `DIGITAL_DELIVERY_IMPORT_ENABLED=true`; the key has an encrypted local Keychain copy, but cross-device restoration has not been tested. No live provider call, recharge, code delivery, checkout or financial transaction is included.
- Phase 06E Marketplace implementation adds public game-account classified browse/search/filter/sort/pagination/details and authenticated owner listing creation/edit/submit/archive/report/image/contact management, with admin moderation and report review. Ownership is enforced in each member write query. Listings are plain text, require policy acceptance, keep unverified contacts private, and require a moderator-verified contact before publication; contact values are encrypted with AES-256-GCM using a distinct `MARKETPLACE_CONTACT_ENCRYPTION_KEY`. Public listing/gear images include only clean, rights-approved, public Media assets. Gaming Gear reuses Catalog, Master Data, Media metadata, shared variants/prices, and the existing multi-program Affiliate Offer tables; public offers expose merchant metadata and use an offer-ID redirect that checks the database offer, program, product, dates and HTTPS destination before recording only the referring host. Admin reports include click counts and only provider-verified conversions/commission amounts; no webhook, conversion creation, checkout, escrow or account credentials are included. The key is configured locally and has an encrypted local Keychain copy; cross-device restoration is unverified. No Aiven schema changes or test data were made.
- Phase 06E read-only runtime acceptance passed on 2026-12-24: health, database health, listing/listing categories, price-sorted listing query, gear/gear categories/brands/featured, digital affiliate offers and Swagger returned HTTP 200 using the running API; unauthenticated member/admin reads returned HTTP 401. Aiven returned 0 listings, 0 listing categories, 0 gear products, 0 gear categories/brands and 0 public affiliate offers, so this is route/connectivity acceptance only; business acceptance needs approved catalog data. The affiliate redirect was not invoked because it records a click. The application was stopped after checks.
- Phase 06F Activities & Promotions implementation adds public activity list/category/detail, homepage/slider, featured, market/game targeting, placements and active promotion list/detail; protected admin list/create/update for activities and promotions; session-protected read-only promotion evaluation; safe target links; approved image references and event poster 16:9 metadata checks; activity scheduling by UTC query windows; and audit records. It reuses eight existing `content` tables (`activities`, `activity_assets`, `activity_targets`, `activity_placements`, `promotions`, `promotion_conditions`, `promotion_products`, and read-only `promotion_redemptions`); no schema or migration changes were made. Promotion evaluation uses integer minor units, enforces product/category/market/first-order, explicit user/role segments and usage limits, never reserves or writes redemptions, and does not stack offers. Read-only runtime acceptance passed on 2026-12-24: health, database health, activities, categories, homepage, slider, featured, market/game activity views, promotions and Swagger JSON returned HTTP 200; unauthenticated admin activity/promotion GETs returned HTTP 401. Aiven returned 0 activities/categories/promotions, so this confirms connectivity and route behavior, not content business acceptance. The NestJS process was stopped after checks; no admin writes or promotion evaluations were called.

## Master Execution Queue

A → B → C → D → E → F ใช้ตาม dependency ของแต่ละรายการ เมื่อ live prerequisite ติด ให้ตรวจงาน source, offline และ isolated fixtures ที่เริ่มได้ต่อไป G–I เป็นงานอนาคตและเริ่มเมื่อได้รับคำสั่งของ phase นั้น

**Phase 09 ปัจจุบัน 25/147 DONE (17.0%)** จาก baseline 24/147 (16.3%) นับเฉพาะ A–F และเฉพาะรายการที่มีหลักฐานครบตาม acceptance gate ของแถวนั้น F-17 ผ่านหลังทดสอบ service worker จริงบน Chromium สถานะที่ใช้คือ DONE, IN_PROGRESS, PARTIAL, BLOCKED, NOT_VERIFIED และ PENDING

| Workstream | DONE / Total | สถานะล่าสุด |
| --- | --- | --- |
| A | 4/12 | ยืนยัน Git refs ล่าสุดและ backup tag แล้ว รอ runtime files, CA, keys และ Redis |
| B | 2/11 | ตรวจ Prisma แบบ offline แล้ว รอ migration history และ schema drift แบบ read-only บน Aiven |
| C | 11/50 | BYShop preview ผ่าน fixture ที่แยกจากฐานข้อมูล รอ provider reads และ Rexzy tunnel |
| D | 0/30 | ตรวจเพิ่มด้วย fixtures สำหรับ Loyalty, Referral และ Check-in |
| E | 0/24 | ตรวจ guest matrix ครบ 110 หน้าตามขอบเขตด้านล่าง และเพิ่มการทดสอบ Admin Loyalty |
| F | 8/20 | PWA offline/recovery ผ่านบน Chromium รอ authenticated actions, visual parity และ Phase 09 final gate |
| G | 0/5 | PENDING |
| H | 0/5 | PENDING |
| I | 0/7 | PENDING |

Workstream คือหัวข้อย่อยของแต่ละตาราง คอลัมน์ Requirement เชื่อมเอกสารและ ID เดิม รหัสคิวไม่เปลี่ยนความหมายของ canonical screen/action IDs

| Requirement | Canonical source |
| --- | --- |
| AG | [AGENTS.md](AGENTS.md) และ [Operations](docs/operations/OPERATIONS.md) |
| DB | [Database Design](docs/database/DATABASE_DESIGN.md) และ [Physical Design](docs/database/DATABASE_PHYSICAL_DESIGN.md) |
| RX, AD, BY | [Provider Integration](docs/integrations/PROVIDER_INTEGRATION.md) และ [API Contracts](docs/api/API_CONTRACTS.md) ตาม provider |
| API | [API Contracts](docs/api/API_CONTRACTS.md) |
| APP, FIN | [Application Architecture](docs/architecture/APPLICATION_ARCHITECTURE.md) โดย FIN อ้างหัวข้อ Financial architecture |
| AUTH, SEC | [Security Architecture](docs/security/SECURITY_ARCHITECTURE.md) |
| GAME | [Game Top-up Requirements](references/requirements/GAME_TOPUP_REQUIREMENTS.md) |
| ADM | [Admin Acceptance](references/requirements/ADMIN_ACCEPTANCE.md) และ V49 admin IDs คงเอกสารเดิมเป็น requirements reference |
| V49 | [Screen Inventory](references/requirements/SCREEN_INVENTORY_V49.md), [Action Inventory](references/requirements/ACTION_INVENTORY_V49.md) และ [Frontend Specification](docs/frontend/FRONTEND_SPECIFICATION.md) |
| QA | [Acceptance Criteria](docs/testing/ACCEPTANCE_CRITERIA.md) |
| MASTER, ARCH | Master V4 และ [Target Architecture](docs/architecture/TARGET_ARCHITECTURE.md) |

| Evidence | Scope |
| --- | --- |
| R | Reconciliation tree ของ `c388601` ที่ `4dad62d` และ tag `backup/windows-e9995dc` |
| W | หลักฐาน Windows canonical ในหัวข้อ Project status ที่ `24498fe` ครอบคลุม source, offline checks และ browser flows ที่ระบุ |
| L | Windows preflight ที่ฐาน `24498fe` พบว่า environment/CA/SSH ยังไม่อยู่และ Redis loopback ปฏิเสธการเชื่อมต่อ ตรวจซ้ำที่ `b141fdf` แล้วยังขาด `backend/.env`, `backend/.env.migrate` และ Aiven CA |
| M | `main` และ `origin/main` ตรงกับ remote ref `b141fdf` ตอนตรวจ โดยมี parent `230de07` และยังมี tag `backup/windows-e9995dc` Diff 1,823 ไฟล์เพิ่มหลักฐานและไฟล์สำรองจาก Mac โดย frontend, backend source/scripts, Prisma และ lockfile ตรงกับ parent |
| Q | Windows ที่ `230de07` ผ่าน backend Vitest 125 และ frontend Vitest 9 tests, typecheck, build และ targeted lint. Playwright ผ่าน 60 checks ใน Chromium, Firefox และ WebKit ครอบคลุม 11,220 guest layout/semantic cases สำหรับ 110 หน้าที่ 17 ความกว้างและ 2 themes พร้อม keyboard, focus, route และ expected guest 401 checks. Chromium บน production build ทดสอบ service worker ควบคุมหน้า, offline fallback และ online recovery. เทียบภาพอ้างอิงเฉพาะ #1 และ #68 ที่ 390 และ 1440 px พบความต่างด้าน navigation, CTA และข้อมูล guest. BYShop preview ตรวจ 4 approved reads ด้วย fetch fixture โดยไม่เชื่อมฐานข้อมูล พร้อม fixtures สำหรับ Loyalty eligibility, Referral replay และ Daily Check-in replay |
| T | Windows ที่ `25f568f` ผ่าน frontend Vitest 9 tests, Nuxt typecheck/build และ targeted ESLint. Admin Loyalty บน Chromium production build กับ loopback API fixture ผ่านการคงข้อมูลเมื่อ create หรือ update ล้มเหลว, การยกเลิกโดยไม่ write, retry, JSON object validation และ layout ที่ 320 px. Guest regression #91–98 ผ่านทั้งสาม engines รวม 816 กรณี ขอบเขตนี้ยังไม่ครอบคลุม live RBAC หรือ full Admin CRUD |

| Blocker | Entry condition |
| --- | --- |
| ENV | คืนค่า `backend/.env`, `backend/.env.migrate`, Aiven CA และ encryption keys เดิมที่งานนั้นต้องใช้ |
| PROVIDER | คืนค่า credential เดิมของ provider ที่ระบุและใช้ read-only contract |
| SSH | คืนค่า Rexzy SSH identity และ Linode host pin จากแหล่งที่ยืนยันแล้ว |
| REDIS | runtime Redis เดิมที่ได้รับอนุญาตตอบ PONG |
| OWNER | เจ้าของให้ข้อมูลสิทธิ์จำหน่าย ราคา หรือเงื่อนไขธุรกิจที่เกี่ยวข้อง |
| GATE | หลักฐาน Phase 09 สำหรับรายการที่ยังไม่ผ่านครบ |
| FUTURE | Phase ก่อนหน้าผ่านและเจ้าของให้เริ่ม phase ถัดไป |

**Phase 09 final gate** ต้องผ่าน API และ business acceptance, 77 customer และ 33 admin screen IDs, authenticated Admin CRUD และ inline actions, Full Action Inventory, visual parity, accessibility, PWA/offline และเมทริกซ์ 110 × 17 × 2 × 3 = 11,220 กรณี พร้อมตรวจ browser console/API errors และ provider safety. Financial flows ใช้ automated fixtures ที่แยกจาก Aiven. รักษา live purchase flags ทั้งสองเป็น false และสถานะ Draft/Internal Staging. Route coverage, fixtures และ legacy results มีขอบเขตตามที่ระบุในหลักฐาน

### A — Environment & Recovery

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A-01 | AG | Canonical source recovery | — | main contains the canonical NestJS/Prisma/Nuxt tree | DONE | R, M | b141fdf | — | Use canonical runtime |
| A-02 | AG | Git history and legacy backup | A-01 | Both histories and backup tag resolve | DONE | R, M | b141fdf | — | Keep tag |
| A-03 | AG | Windows native runtime | A-01 | Pinned pnpm install and native builds pass | DONE | W | 24498fe | — | Use native Windows commands |
| A-04 | AG | Windows development scripts | A-03 | Build and Playwright launcher run on Windows | DONE | W | 24498fe | — | Use loopback for tests |
| A-05 | AG | backend/.env recovery | A-01 | Approved runtime environment present | BLOCKED | L | 24498fe | ENV | Restore runtime file |
| A-06 | AG | backend/.env.migrate recovery | A-01 | Approved direct migration URL present | BLOCKED | L | 24498fe | ENV | Restore migration file |
| A-07 | AG | Aiven CA recovery | A-06 | Original CA present and paths valid | BLOCKED | L | 24498fe | ENV | Restore CA and check paths |
| A-08 | AG | Original encryption keys recovery | A-05 | Existing keys and versions available | BLOCKED | L | 24498fe | ENV | Restore original keys |
| A-09 | AG | Provider credentials recovery | A-05 | Approved keys present for all three clients | BLOCKED | L | 24498fe | ENV | Restore keys by provider |
| A-10 | AG | SSH identity and Linode host pin | A-01 | Authorized key and out-of-band verified pin present | BLOCKED | L | 24498fe | SSH | Restore identity and pin |
| A-11 | AG | Redis runtime | A-03 | Approved loopback Redis returns PONG | BLOCKED | L | 24498fe | REDIS | Start existing runtime and retry PING |
| A-12 | AG | Backend and frontend startup | A-03,A-05,A-07 | Both native services run with live readiness checks | PARTIAL | W,L | 24498fe | ENV | Start API when runtime env and CA are restored |
### B — Database & Data Integrity

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B-01 | DB | Prisma schema validation | A-03 | Canonical schema validates offline | DONE | W | 24498fe | — | Repeat on schema change |
| B-02 | DB | Prisma client generation | B-01 | Native Prisma client generated offline | DONE | W | 24498fe | — | Repeat on schema change |
| B-03 | DB | Aiven TLS verify-full | A-06,A-07 | Configured endpoint validates the original CA and hostname | BLOCKED | L | 24498fe | ENV | Verify TLS using the approved connection |
| B-04 | DB | Database connectivity | B-03,A-05 | Aiven read-only health succeeds | BLOCKED | L | 24498fe | ENV | Run database health |
| B-05 | DB | Migration history | B-03 | Live history matches canonical revisions | BLOCKED | L | 24498fe | ENV | Run Prisma migrate status |
| B-06 | DB | Schema drift | B-05 | Read-only datasource-to-schema comparison shows no unexpected drift | BLOCKED | L | 24498fe | ENV | Run Prisma migrate diff |
| B-07 | DB | Engagement, SEO and Legal migration | B-05,B-06 | Live metadata confirms 20261226120000_phase09_engagement_seo_legal | BLOCKED | L | 24498fe | ENV | Verify existing revision |
| B-08 | DB | Database permissions | B-04 | Expected development roles and access verified | BLOCKED | L | 24498fe | ENV | Inspect grants read-only |
| B-09 | DB | Connection pool | B-04 | Native client respects approved pool limits | BLOCKED | L | 24498fe | ENV | Check configured limit and runtime |
| B-10 | DB | Encryption key compatibility | A-08,B-04 | Existing data can be read with original key versions in approved scope | BLOCKED | L | 24498fe | ENV | Verify compatibility without exporting values |
| B-11 | DB | Backup and recovery readiness | B-04 | Current Aiven backup and recovery point confirmed | BLOCKED | L | 24498fe | ENV | Verify backup metadata without restore |
### C1 — Rexzy

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1-01 | RX | Provider adapter | A-03 | Documented read transport and routes pass contract tests | DONE | W | 24498fe | — | Keep fixture regression |
| C1-02 | RX | Windows PowerShell tunnel | A-03 | Launcher parses and fails closed on missing prerequisites | DONE | W | 24498fe | — | Verify live operation separately |
| C1-03 | RX | Fail-closed | C1-01,C1-02 | Unavailable tunnel stops the read instead of issuing an API request | DONE | W | 24498fe | — | Keep negative test |
| C1-04 | RX | No direct fallback | C1-01 | Transport contract rejects a direct fallback | DONE | W | 24498fe | — | Keep transport regression |
| C1-05 | RX | SSH identity | A-10 | Authorized identity is available on Windows | BLOCKED | L | 24498fe | SSH | Validate file and permissions |
| C1-06 | RX | Linode host pin | A-10 | Existing pin matches approved host identity | BLOCKED | L | 24498fe | SSH | Verify pin before connecting |
| C1-07 | RX | Tunnel connectivity | C1-05,C1-06 | Existing Linode opens loopback SOCKS listener only | BLOCKED | L | 24498fe | SSH | Start and verify Windows tunnel |
| C1-08 | RX | Static IPv4 verification | C1-07 | Rexzy trace reports 139.162.26.11 through SOCKS | BLOCKED | L | 24498fe | SSH | Run tunnel Verify |
| C1-09 | RX | Balance API | C1-08,A-09 | Approved balance read succeeds through SOCKS | BLOCKED | L | 24498fe | SSH+PROVIDER | Read balance |
| C1-10 | RX | Game catalog | C1-09 | Approved game list and detail reconcile | BLOCKED | L | 24498fe | SSH+PROVIDER | Read game catalog |
| C1-11 | RX | Mobile catalog | C1-09 | Approved mobile list and detail reconcile | BLOCKED | L | 24498fe | SSH+PROVIDER | Read mobile catalog |
| C1-12 | RX | Prepaid catalog | C1-09 | Approved prepaid list and detail reconcile | BLOCKED | L | 24498fe | SSH+PROVIDER | Read prepaid catalog |
| C1-13 | RX | Catalog reconciliation | C1-10,C1-11,C1-12,B-07 | Complete snapshot and replay preserve draft provenance and recorded costs | BLOCKED | L | 24498fe | SSH+PROVIDER+ENV | Compare snapshot with staging |
### C2 — ADS4U

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C2-01 | AD | Provider adapter | A-03 | Approved client contracts pass fixtures | DONE | W | 24498fe | — | Keep fixture regression |
| C2-02 | AD | Direct HTTPS | C2-01 | Read action uses approved HTTPS origin without Rexzy proxy | DONE | W | 24498fe | — | Keep transport regression |
| C2-03 | AD | Credential recovery | A-09 | Existing ADS4U credential is configured | BLOCKED | L | 24498fe | PROVIDER | Restore key |
| C2-04 | AD | Balance API | C2-03 | Authorized balance read succeeds | BLOCKED | L | 24498fe | PROVIDER | Read balance |
| C2-05 | AD | Service catalog | C2-03 | Approved internal services read succeeds | BLOCKED | L | 24498fe | PROVIDER | Read service catalog |
| C2-06 | AD | Category mapping | C2-05 | Provider category identity verified against snapshot | BLOCKED | L | 24498fe | PROVIDER | Compare internal categories |
| C2-07 | AD | Price and service reconciliation | C2-05,C2-06,B-07 | Complete snapshot and missing-service reconciliation preserve staging policy | BLOCKED | L | 24498fe | PROVIDER+ENV | Compare staging snapshot |
### C3 — BYShop

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C3-01 | BY | API contract | A-01 | Repository specifies approved origins, operations and restrictions | DONE | W | 24498fe | — | Enforce documented read routes |
| C3-02 | BY | Provider adapter completion | C3-01 | Approved read client and safety fixtures pass | DONE | W, Q | 230de07 | — | Verify the four approved reads using the recovered credential |
| C3-03 | BY | Credential recovery | A-09 | Existing BYShop credential is configured | BLOCKED | L | 24498fe | PROVIDER | Restore key |
| C3-04 | BY | Balance API | C3-02,C3-03 | Approved balance read succeeds | BLOCKED | L, Q | 230de07 | PROVIDER | Read balance |
| C3-05 | BY | Product catalog | C3-02,C3-03 | Complete catalog reads with distinct product IDs | BLOCKED | L, Q | 230de07 | PROVIDER | Preview catalog |
| C3-06 | BY | Product by ID | C3-05 | Details match requested non-test ID | BLOCKED | L, Q | 230de07 | PROVIDER | Compare live detail |
| C3-07 | BY | Product by category | C3-05 | Returned category matches and includes catalog probe | BLOCKED | L, Q | 230de07 | PROVIDER | Compare live category |
| C3-08 | BY | History read-only | C3-02,C3-03 | Approved history returns scrubbed metadata only | BLOCKED | L | 24498fe | PROVIDER | Run restricted read after gate |
| C3-09 | BY | Stock and availability validation | C3-02 | Unknown and unavailable values fail closed in fixtures | DONE | W | 24498fe | — | Keep stock regression |
| C3-10 | BY | TEST ID 100 exclusion | C3-02 | Test ID stays unavailable and outside active flow | DONE | W | 24498fe | — | Keep negative test |
| C3-11 | BY | Catalog sync into Aiven | C3-06,C3-07,B-07 | Verified snapshot imports to internal staging only | BLOCKED | L | 24498fe | PROVIDER+ENV | Preview then verify staging before sync |
| C3-12 | BY | Price history | C3-11 | History records observed reseller cost and changes only | BLOCKED | L | 24498fe | ENV | Inspect staged price history |
| C3-13 | BY | Idempotency | C3-11 | Replay leaves product and variant identities unique | BLOCKED | L | 24498fe | ENV | Verify replay |
| C3-14 | BY | Product mapping | C3-11 | Authorized mapping keeps inactive and draft records private | BLOCKED | L | 24498fe | ENV | Verify draft mapping |
| C3-15 | BY | Secure digital delivery | C3-02,B-10 | Existing crypto and eligible delivery workflow verified without issuing real credentials | PARTIAL | W,L | 24498fe | ENV | Verify fixture and original key compatibility |
| C3-16 | BY | Order reconciliation | C3-08,D-15 | Authorized read history reconciles with stored orders without provider mutation | BLOCKED | L | 24498fe | PROVIDER+ENV | Verify approved history mapping |
| C3-17 | BY | Admin integration | C3-02,F-09 | Authorized admin can read preview and staged details | PARTIAL | W | 24498fe | — | Run authenticated preview acceptance |
| C3-18 | BY | User frontend integration | C3-14,F-08 | Public Membership exposes only eligible published canonical records | PARTIAL | W | 24498fe | — | Verify customer flow with approved data |
| C3-19 | BY | Commercial rights and resale gate | C3-14 | Owner documents resale approval before any publication | BLOCKED | L | 24498fe | OWNER | Obtain approved rights record and keep drafts internal |
### C4 — Shared Provider Management

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C4-01 | API | Provider dashboard | C1-01,C2-01,C3-02,F-09 | Admin reads status and isolation by provider | PARTIAL | W | 24498fe | — | Verify dashboard as authorized admin |
| C4-02 | API | Balance management | C1-09,C2-04,C3-04 | Provider balances remain distinct from the wallet | BLOCKED | L | 24498fe | SSH+PROVIDER | Compare authorized balance reads |
| C4-03 | API | Manual sync | C1-13,C2-07,C3-11 | Only guarded internal sync path can update staging | BLOCKED | L | 24498fe | ENV+PROVIDER | Verify authorized manual preview and sync |
| C4-04 | API | Scheduled sync | A-11,D-29 | Authorized schedule executes only enabled read operation | BLOCKED | L | 24498fe | REDIS | Verify existing worker prerequisites |
| C4-05 | API | Sync history | C4-03 | Admin sees redacted result and timestamps | NOT_VERIFIED | — | — | — | Test authorized history view |
| C4-06 | API | Product mapping | C3-14,F-09 | Mapping records preserve provenance and publication gates | NOT_VERIFIED | — | — | — | Test mapping in isolated fixtures |
| C4-07 | API | Cost, markup and retail price configuration | D-04,F-09 | Owner-supplied price changes are audited and provider cost remains separate | BLOCKED | L | 24498fe | OWNER | Verify with approved owner inputs |
| C4-08 | API | Stock and availability | C3-09,C4-03 | Provider snapshot preserves availability and source status | PARTIAL | W | 24498fe | — | Verify staging projections |
| C4-09 | API | Provider health | C1-09,C2-04,C3-04 | Accurate status for each configured provider | BLOCKED | L | 24498fe | PROVIDER+SSH | Collect separate health results |
| C4-10 | API | Error handling | C1-03,C2-02,C3-02 | Provider failures are bounded and summaries are redacted | PARTIAL | W | 24498fe | — | Regression-test remaining errors |
| C4-11 | API | Provider isolation | C1-04,C2-02,C3-02 | Each adapter rejects prohibited routes and purchase stays disabled | DONE | W | 24498fe | — | Keep provider safety regression |
### D — Backend & Business Logic

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D-01 | AUTH | Authentication | F-01 | Access, account recovery, verified email and MFA gates | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-02 | AUTH | User Management | F-01 | Owner and member user lifecycle with audit | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-03 | AUTH | Authorization/RBAC | F-01 | Permission isolation and owner protection | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-04 | APP | Catalog | F-01 | Published-only reads and authorized price changes | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-05 | GAME | Game Top-up | F-01 | Valid quote and simulated fulfillment using fixtures | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-06 | APP | Social Services | F-01 | Authorized catalog, quote and input validation | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-07 | APP | Digital Membership | F-01 | Published offers and encrypted fulfillment with fixtures | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-08 | APP | Mobile Top-up | F-01 | Network and phone validation through reviewed checkout | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-09 | APP | Prepaid Cards | F-01 | Published products and secured inventory delivery | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-10 | APP | Game Account Listings | F-01 | Owner edits, moderation and protected contact | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-11 | APP | Gaming Gear Affiliate | F-01 | Eligible offers and audited outbound navigation | NOT_VERIFIED | — | — | — | Verify missing service and business scenarios |
| D-12 | FIN | Cart/Checkout | F-01,F-18 | Backend pricing, eligibility and duplicate protection in fixtures | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-13 | FIN | Wallet/Ledger | F-01,F-18 | Balanced exactly-once journals and reservations in isolated fixtures | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-14 | FIN | Payment | F-01,F-18 | Verified payment transition and duplicates in isolated fixtures | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-15 | FIN | Order Management | F-01,F-18 | Role-scoped state changes and reconciliation in fixtures | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-16 | FIN | Refund | F-01,F-18 | Authorized idempotent reversal in isolated fixtures | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-17 | API | Loyalty/VIP | F-01 | Inactive and active programs and approved tier rules | PARTIAL | W, Q, T | 25f568f | — | Verify tier assignment and audited administration with scoped sessions |
| D-18 | API | Referral | F-01 | Flag, unique attribution, self-referral rejection and audited state | PARTIAL | W, Q | 230de07 | — | Verify the scoped referral lifecycle and audit record |
| D-19 | API | Daily Check-in | F-01 | Business timezone, one record per day and reward gate | PARTIAL | W, Q | 230de07 | — | Verify timezone rollover and reward eligibility |
| D-20 | API | Promotion | F-01 | Owner-approved eligibility, limits and stacking behavior | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-21 | API | Activities | F-01 | Effective publication and eligible placements | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-22 | API | Support | F-01 | Owner-scoped tickets, replies and admin resolution | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-23 | API | Reviews | F-01 | Eligibility and audited moderation | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-24 | API | Notifications | F-01 | Scoped feeds and read-state persistence | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-25 | API | SEO/AEO | F-01 | Published metadata and noindex for unavailable or private routes | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-26 | API | Legal Content | F-01 | Effective version only and controlled draft publication | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-27 | ADM | Admin Management | F-01 | Authorized audited CRUD and protected reads | PARTIAL | W, T | 25f568f | — | Verify authorization and audit records for admin actions |
| D-28 | AUTH | Audit/Security Events | F-01 | Actor tracking, permission boundaries and redaction | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
| D-29 | APP | Scheduled Jobs | A-11 | Authorized jobs execute with bounded retries and recovery | BLOCKED | L | 24498fe | REDIS | Verify authorized Redis then resume worker checks |
| D-30 | API | API Contract | F-01 | OpenAPI, validation and existing clients agree | PARTIAL | W | 24498fe | — | Verify missing service and business scenarios |
### E — Frontend & UI/UX

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E-01 | V49 | Global Layout/Navigation (#1–2, #103–106) | F-06 | Keyboard, navigation and layout | PARTIAL | W, Q | 230de07 | — | Check authenticated navigation and reference layout |
| E-02 | V49 | Homepage/Activities (#1, #3–4, #58–60) | F-06 | Published activity states and detail links | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-03 | V49 | Authentication/Account (#29–39) | F-06 | Auth forms, privacy and account actions | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-04 | V49 | Game Top-up (#6–12) | F-06 | Select packages and validate review | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-05 | V49 | Social Services (#13–17) | F-06 | Service filters and order-form validation | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-06 | V49 | Digital Membership (#26–28) | F-06 | Published offers and comparison | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-07 | V49 | Mobile Top-up/Prepaid (#107–108) | F-06 | Utility inputs and review | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-08 | V49 | Game Account Listings (#18–21) | F-06 | Listing ownership and contact states | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-09 | V49 | Gaming Gear (#22–25) | F-06 | Filters, comparison and approved offers | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-10 | V49 | Cart/Checkout/Payment (#45–49) | F-06 | Review, validation and fixture-only transaction path | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-11 | V49 | Orders/Refunds/Wallet (#50–53) | F-06 | Owned history, pagination and refund states | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-12 | V49 | Loyalty/Referral/Check-in (#41–44) | F-06 | Rewards flags, referral and duplicate protection | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-13 | V49 | Support/Reviews/Notifications (#5, #40, #61–65) | F-06 | Owner-scoped actions and error recovery | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-14 | V49 | SEO/Content/Legal (#54–60, #66–71) | F-06 | Public metadata and effective policies | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-15 | V49 | Admin Dashboard (#72) | F-06,F-09 | Authorized overview and navigation | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-16 | V49 | Admin User/Permission (#75–76) | F-06,F-09 | User and role CRUD with permission checks | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-17 | V49 | Admin Catalog/Provider (#77–88, #109–110) | F-06,F-09 | Draft CRUD, sync preview and mapping | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-18 | V49 | Admin Finance/Order (#73–74, #89–91) | F-06,F-09 | Read scoping and fixture-only financial actions | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-19 | V49 | Admin Marketing/Content (#92–97) | F-06,F-09 | Editor workflows and published content | PARTIAL | W, T | 25f568f | — | Verify authenticated editors, publication states and remaining actions |
| E-20 | V49 | Admin Support/Audit/Settings (#98–102) | F-06,F-09 | Ticket, audit and setting actions | PARTIAL | W | 24498fe | — | Capture remaining action and visual evidence |
| E-21 | V49 | Shared Components (#1–110) | F-06 | Accessible shared controls and state panels | PARTIAL | W, Q | 230de07 | — | Exercise populated and authenticated component states |
| E-22 | V49 | Light/Dark Theme (#1–110) | F-06 | Theme persistence and both palettes | PARTIAL | W, Q | 230de07 | — | Verify both themes on authenticated and populated screens |
| E-23 | V49 | Responsive Layout (#1–110) | F-06 | 17 widths with named controls and no clipping | PARTIAL | W, Q, T | 25f568f | — | Verify the authenticated and populated matrix |
| E-24 | V49 | Localization/Accessibility (#1–110) | F-06 | Source labels, keyboard and assistive semantics | PARTIAL | W, Q, T | 25f568f | — | Audit authenticated forms and remaining assistive behaviors |
### F — QA & Phase 09 Acceptance

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-01 | QA | Backend unit tests | A-03 | Canonical Vitest suite passes | DONE | Q | 230de07 | — | Run on backend changes |
| F-02 | QA | Frontend unit tests | A-03 | Canonical Nuxt Vitest suite passes | DONE | T | 25f568f | — | Run on frontend changes |
| F-03 | QA | Typecheck | A-03 | Backend and Nuxt typecheck pass | DONE | Q, T | 25f568f | — | Repeat after code changes |
| F-04 | QA | Build | F-03 | Native builds pass | DONE | Q, T | 25f568f | — | Repeat after code changes |
| F-05 | QA | Prisma validate and generate | B-01,B-02 | Both offline checks pass | DONE | W | 24498fe | — | Repeat on schema change |
| F-06 | QA | V49 route coverage | F-04 | 77 user and 33 admin route surfaces resolve | DONE | W, Q, T | 25f568f | — | Keep route regression |
| F-07 | QA | API integration | A-12,B-07 | Live-backed contract and read paths pass | BLOCKED | L | 24498fe | ENV | Run approved live API checks |
| F-08 | QA | Authenticated user actions | F-06,F-07 | All inventory actions pass with scoped user sessions | PARTIAL | W, Q | 230de07 | — | Exercise inventory actions with scoped user sessions |
| F-09 | QA | Authenticated Admin CRUD | F-06,F-07 | 33 screen contexts and inline CRUD pass with proper authorization | PARTIAL | W, T | 25f568f | — | Verify scoped permission, audit and CRUD across all 33 contexts |
| F-10 | QA | Full Action Inventory | F-08,F-09 | Every preserved action has a disposition and evidence | NOT_VERIFIED | W | 24498fe | — | Record and verify action coverage |
| F-11 | QA | Visual parity | F-06,F-12 | Reference captures and canonical screens reviewed by role and state | PARTIAL | Q | 230de07 | — | Resolve differences on #1 and #68 and compare remaining role/state captures |
| F-12 | QA | Responsive matrix | F-06,F-14 | All 110 x 17 x 2 x 3 cases pass for required states | PARTIAL | W, Q, T | 25f568f | — | Run authenticated and populated states |
| F-13 | QA | Light and dark regression | F-12 | Both themes render and persist for required states | PARTIAL | W, Q | 230de07 | — | Verify persistence for authenticated and populated states |
| F-14 | QA | Cross-browser | F-06 | Chromium, Firefox and WebKit meet acceptance | PARTIAL | W, Q, T | 25f568f | — | Verify remaining authenticated and offline flows by engine |
| F-15 | QA | Accessibility | F-06,F-12 | Names, landmarks, focus, keyboard and required checks pass | PARTIAL | W, Q, T | 25f568f | — | Audit interactive and authenticated states |
| F-16 | QA | Browser console and API errors | F-07,F-14 | No unexpected network, console or hydration errors | PARTIAL | W, Q | 230de07 | — | Audit live-backed and authenticated fixture scenarios |
| F-17 | QA | PWA and offline | F-04 | Actual worker offline fallback and recovery pass | DONE | Q | 230de07 | — | Repeat after service worker changes |
| F-18 | QA | Business flow acceptance | F-07,F-08,F-09 | Critical workflows pass with isolated financial fixtures | PARTIAL | W, Q, T | 25f568f | — | Run remaining business fixtures and owner-backed review |
| F-19 | QA | Provider safety regression | C1-03,C1-04,C3-10,C4-11 | Approved reads only, flags false, draft private | DONE | W, Q | 230de07 | — | Repeat on provider changes |
| F-20 | QA | Phase 09 final gate | A-12,B-11,C4-10,D-30,E-24,F-01–F-19 | All applicable Phase 09 tasks evidenced and accepted | BLOCKED | L | 24498fe | GATE | Close open dependencies and review evidence |
### G — Phase 10 Full System Integration

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| G-01 | MASTER | End-to-End Integration | F-20 | Phase 10 end-to-end integration accepted | PENDING | — | — | FUTURE | Wait for Phase 10 directive |
| G-02 | MASTER | Transaction Integrity | G-01 | Phase 10 transaction integrity accepted | PENDING | — | — | FUTURE | Wait for Phase 10 directive |
| G-03 | MASTER | Redis/BullMQ Worker Integration | G-01 | Phase 10 redis/bullmq worker integration accepted | PENDING | — | — | FUTURE | Wait for Phase 10 directive |
| G-04 | MASTER | Failure Recovery | G-01 | Phase 10 failure recovery accepted | PENDING | — | — | FUTURE | Wait for Phase 10 directive |
| G-05 | MASTER | Integration Acceptance | G-01 | Phase 10 integration acceptance accepted | PENDING | — | — | FUTURE | Wait for Phase 10 directive |
### H — Phase 11 Security & Performance

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| H-01 | SEC | Application Security | G-05 | Phase 11 application security accepted | PENDING | — | — | FUTURE | Wait for Phase 11 directive |
| H-02 | SEC | Dependency Security | H-01 | Phase 11 dependency security accepted | PENDING | — | — | FUTURE | Wait for Phase 11 directive |
| H-03 | SEC | Performance | H-01 | Phase 11 performance accepted | PENDING | — | — | FUTURE | Wait for Phase 11 directive |
| H-04 | SEC | Observability | H-01 | Phase 11 observability accepted | PENDING | — | — | FUTURE | Wait for Phase 11 directive |
| H-05 | SEC | Security/Performance Acceptance | H-01 | Phase 11 security/performance acceptance accepted | PENDING | — | — | FUTURE | Wait for Phase 11 directive |
### I — Phase 12 Production Readiness

| Task | Requirement | Description | Depends on | Acceptance gate | Status | Evidence | Commit | Blocker | Next action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| I-01 | ARCH | Production Kubernetes | H-05 | Phase 12 production kubernetes accepted | PENDING | — | — | FUTURE | Wait for Phase 12 directive |
| I-02 | ARCH | CI/CD | I-01 | Phase 12 ci/cd accepted | PENDING | — | — | FUTURE | Wait for Phase 12 directive |
| I-03 | ARCH | Backup/DR | I-01 | Phase 12 backup/dr accepted | PENDING | — | — | FUTURE | Wait for Phase 12 directive |
| I-04 | ARCH | Production Configuration | I-01 | Phase 12 production configuration accepted | PENDING | — | — | FUTURE | Wait for Phase 12 directive |
| I-05 | ARCH | UAT/Rollback | I-01 | Phase 12 uat/rollback accepted | PENDING | — | — | FUTURE | Wait for Phase 12 directive |
| I-06 | ARCH | Production Deployment | I-01 | Phase 12 production deployment accepted | PENDING | — | — | FUTURE | Wait for Phase 12 directive |
| I-07 | ARCH | Post-production Features | I-01 | Phase 12 post-production features accepted | PENDING | — | — | FUTURE | Wait for Phase 12 directive |

## Governing documents

`AGENTS.md` defines the active root and authority order. Canonical details are in `docs/architecture/`, `docs/database/`, and the remaining documents indexed in `docs/INDEX.md`. Canonical V49 design reference: https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/

The owner approved the existing 17-schema / 130-table baseline. Prisma models and the initial migration in `backend/prisma/` were applied to Aiven using `prisma migrate deploy`. Owner waived local PostgreSQL/Docker rehearsal and local acceptance as prerequisites. Native macOS Node.js/pnpm is the development runtime; Prisma Migrate is the only schema authority. Preserve shared master data and financial, access-control, audit, multi-provider and idempotency invariants. The owner approved `masteradmin` for both runtime and migration as a Development-only exception; separate `socialone_app` and `socialone_migrator` roles remain a Production Release prerequisite.

## Development status

Direct Aiven preflight confirmed a managed backup point before the approved additive migration. Migration `20261224120000_support_review_reports` is applied and Prisma reports the database up to date. Read-only catalog verification found 17 application schemas, 131 business tables, 131 PKs, 228 FKs, 221 CHECK constraints, 102 secondary unique indexes and 228 non-unique indexes; counts exclude the existing `public.newtable` and Prisma metadata. All 131 application tables are owned by `masteradmin`. NestJS `/v1/health/database` returned HTTP 200 against Aiven with TLS verification and a maximum pool size of 3. The service limit is 20 connections; the read-only check observed one active connection including its own session. Database size was 30,291,647 bytes. `public.newtable` remains present with 0 rows. A managed backup point was confirmed before migration; restore was not tested. Local PostgreSQL checks were **SKIPPED_BY_OWNER**. The owner-approved `masteradmin` Development exception has DDL capability and no CREATEROLE; `socialone_app` and `socialone_migrator` do not exist and remain a pre-Production prerequisite. No push or deployment occurred. Do not create Master V5.


- Phase 06G Financial Core implements central wallet operations over existing schemas. Fourteen THB logical ledger accounts are provisioned in separate `test` and `live` scopes; no wallet, opening balance or ledger transaction was created. Internal wallet services support credit only from a verified settled wallet-funding payment, debit only from a locked backend-priced awaiting-payment order, reserve/capture/release with exactly-once terminal journals, approved wallet-order refunds, and deferred-to-sales revenue recognition after delivery. Reservation is represented by an immutable reserve ledger transaction tied to a locked order; it reduces available funds without reducing total balance. Capture reduces total balance; release restores available balance. Unknown outcomes cannot release funds. Ledger writes and wallet projections use serializable transactions, row locks, idempotency and same-transaction outbox records. A verified payment provider adapter is still absent, so live payment/funding/provider refund/settlement and external reconciliation remain pending; no runtime path can fabricate payment success. Reconciliation accounts for open reservations and does not auto-correct. No Aiven financial test transaction was performed. PostgreSQL transaction integrity/concurrency acceptance is NOT_RUN.
- Phase 09 status: **IMPLEMENTATION SURFACES 110/110; FULL ACCEPTANCE PARTIAL**. All 77 customer and 33 admin route surfaces exist. Phase 09 adds Loyalty/VIP, referral, daily check-in, SEO metadata and versioned Legal persistence in additive Prisma migration `20261226120000_phase09_engagement_seo_legal`, applied to Aiven `socialone_db` on 2026-12-25 after confirming the same-day managed backup and that it was the only pending migration. New programs, rewards and Legal documents default inactive/Draft; public Legal reads require an effective published version and an enabled document. Customer Loyalty/referral/check-in APIs and protected admin program/version management are implemented. Admin #96 now has language/SEO editing and Legal draft/version management. Backend tests (115 across 36 files), frontend tests (9 across 4 files), backend lint, backend typecheck and Prisma validation pass. The frontend Nuxt typecheck and Playwright suite could not be rerun to completion in this pass because workspace dependency state is inconsistent and the browser matrix closes its context; the installed SSR run previously confirmed the 110 routes resolve below HTTP 500, but visual/accessibility matrix acceptance is not established. These are implementation/unit checks; authenticated admin mutation acceptance, complete Action Inventory, all 33 CRUD/inline workflows, visual fidelity, full accessibility, all responsive/theme combinations and Business Acceptance remain incomplete or NOT_RUN. The Playwright surface matrix is not complete action acceptance. Provider-backed unpublished data remains excluded from public routes.
- BYShop read-only integration is implemented under the approved provider contract. The client reads balance, catalog/detail/category and gated history. The guarded catalog script stages only internal drafts, and Admin supports read-only preview. Public Membership continues to use published canonical records. The Windows checkout has not received `BYSHOP_APIKEY`; live read and sync acceptance are pending. `BYSHOP_LIVE_PURCHASE_ENABLED=false` is enforced.
