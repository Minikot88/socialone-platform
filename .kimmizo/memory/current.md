# Kimmizo Current Context

Goal: SocialOne Master V4 Local Marketplace
Status: partial

## Boss constraints
- Local only, Test Wallet, preserve legacy 8000, keep V4 Master

## Decisions
- Solo standard. Candidate Compose Test on 127.0.0.1:18014; additive revision 0002_marketplace.
- Marketplace DONE 1/11 separately from historical V4 weighted metric.

## Files
- backend/app/api/v1/shop.py
- backend/app/api/v1/content.py
- frontend/src/pages/Storefront.vue
- TASK_REGISTER.md

## Tests
- PASS 42 legacy + 6 transport, Ruff, Vue build, Chrome legacy/Vue and Marketplace E2E; ledger and delivery differences 0.
- PASS pre-migration restore and targeted Gitleaks and Trivy High/Critical scan.

## Evidence
- data/v4-marketplace-e2e-final.log
- data/v4-marketplace-integrity.log
- V4_EXECUTION_REPORT.md

## Blockers
- 24term and 24Social read-only keys and opt-in absent in checked runtime. Standard Windows process still fails 0x8007000F; approved command works.

## Next actions
- Owner configures approved read-only keys locally; verify per provider and review drafts. Continue cart, refunds, security/accessibility gates and no cutover before acceptance.

## Continuation 2026-12-14 02:37 ICT
- Social Catalog UI delta is now recorded in TASK_REGISTER.md, PROJECT_STATUS.md, and V4_EXECUTION_REPORT.md; no task IDs or status counts changed.
- Real QA Browser recheck on 127.0.0.1:18015/v4/th/services showed localized title, search/category controls, 0 public services, approval explanation, and catalog-only/no-orders notice. QA only; no Main acceptance.
- Focused UI tests 28/28, typecheck, scoped ESLint, and Vite build pass are prior current-candidate evidence; A24 scoped independent review is pending.
- Provider writes, orders, payments, Main/18014 runtime and databases were not touched.

- A24 scoped review returned PARTIAL: Browser UI state present, but the PWA update prompt and unavailable bundle identity mean QA served build cannot be tied to source. We selected update/reload; the same UI rendered and prompt disappeared, but build identity remains unverified.

- A02 read-only 24term re-review: no further safe local fix supported by current authoritative contract; live submit/cancel/refill remain guarded. Existing P0 test evidence 41 passed / 8 skipped / 16 subtests; reviewer did not rerun. Next fresh loopback runtime check assigned A22, read-only only.

- A22 fresh loopback GET 2026-12-13T19:41:25Z: 8000 ready/root 200 V4-style Vue, mock, fixtures=false, catalog 62/0; 18014 200 but Legacy Demo shell; 18015 200 Uvicorn QA fixtures=true. Listener PID and Docker image/DB/worker/mount identity remain unknown/denied. No runtime mutation. 8000 remains held.

- Main real Browser 2026-12-13T19:42Z: / renders old Home and ร้านรหัสเกม; /v4/th/services shows sync-only panel 339/75/0, timestamp Dec 12 16:38 +07. Main is not serving current Social UI candidate. Docker/image identity remains unverified; no Login/write/order/payment/runtime change. Main release held.

- 2026-12-13T19:53Z QA live catalog sync succeeded: 24Social 350/76 (3 changed, 347 unchanged; 0 explicit THB units), 24term 62/673/62 images/56 with packages. Only catalog actions; QA DB only; QA API/payment flags remain off; no public Social rows.
- Main Health passed, but main-local.ps1 -Action Sync stopped at PWA-active guard line 323 before API calls. Active worker lacks provider secrets/flags; sync overlay omitted. Do not bypass PWA gate.
- Main Browser shows old Home/shop label and Social sync 339/75/0; five direct market routes loaded. Current main release remains HOLD. A24 Social UI scope verdict PARTIAL due served QA build identity unknown.

- A03 gpt-6-luna/low completed Thai storefront.001 label update plus focused assertion. Vitest 7/7, client build + vue-tsc PASS, QA Browser after PWA reload shows five equal cards and CTA ตลาดไอดีเกม. Main remains old image. Source label change not a Main cutover; no Task closed.

- 2026-12-13T20:21Z Social publication review: A05/A11/A14 read-only audit confirms 350 real QA imports/76 categories and zero public due per-item review/source/policy/price-unit gates; no auto-approval. Source candidate adds explicit reason-required Rejected status, accurate pending/approved/published/rejected Admin counts and 14-locale labels; migration 0032 added but not applied. Frontend tests 25/25, client build/typecheck PASS, offline Social projection 29/29, Alembic history and 14 locale JSON pass. QA 18015 was restored and Health verified at 0031, provider/payment disabled; Browser shows Social empty state. Global revision change to 0032 rejected by automatic review due Main readiness impact at schema 0031; PostgreSQL workflow test remains blocked, no Main/18014 mutation, no task closure. Checkpoint: `.kimmizo/runtime/checkpoints/20261214-social-rejected-workflow.json`.

- 2026-12-13T20:22Z A04 previously unrun `tests/test_game_topup.py` now executes in project Python: 5 tests + 16 subtests PASS; transport is mocked. A12 rights audit confirms 0/62 game images are commercially cleared; QA previews remain private/unverified. Media provenance tests 14 PASS. QA Health remains ready on 18015 schema 0031. MKT-03 partial; no ID closed. Checkpoint: `.kimmizo/runtime/checkpoints/20261214-game-assets-24term.json`.

- 2026-12-13T20:33Z: Main/18014/18015 readiness GET all 200; Main browser Root shows five markets, no payment/top-up, legacy “ร้านรหัสเกม” wording and game art awaiting rights review. Served JS SHA256 differs from current workspace client dist asset (served hash 44E255A6…, workspace 35EEFEEB…). Active image/DB identity not verified; no mutation. A21 read-only drift audit running; checkpoint `.kimmizo/runtime/checkpoints/20261214-main-artifact-drift.json`.

- A21 read-only clarification: “ร้านรหัสเกม” `/shop` is a separate digital-product store link, not the game-account classified market. Current market nav source targets `/game-accounts`; avoid global locale replacement. Served Main hash differs from workspace build; active image identity unknown. No mutation.

- Main Browser direct route smoke at 2026-12-13 20:33Z: 5/5 market paths displayed expected title/heading. Social Main UI still sync-only (339/75/0), unlike QA latest 350/76; game art rights-pending; account selector and affiliate sample filter routes rendered. Not functional/A24 acceptance.

- 2026-12-13T20:41Z A14 fixed SocialCatalog empty-search messaging and reset visibility; replaced obsolete sync-summary tests. Root reran focused Vitest 4/4 PASS; diff-check clean. Candidate not built/deployed; Main remains artifact-drifted; no publication/data/runtime writes, no task closure. A14 completed.

- 2026-12-13T20:43Z Social catalog regression correction: updated stale max-price test selector; combined three test files 30/30 PASS, frontend vue-tsc typecheck PASS. Initial red failure preserved in report. Candidate source only, no build/deploy/runtime/schema/provider/DB writes; no task closure.

- A24 independent evidence review: cutover and Full Local Acceptance remain PARTIAL; routes 5/5 render but no active image/DB identity, login/admin flows, transaction/API, rollback rehearsal, fresh integrated regression or rights-cleared art. No Task closure. Checkpoint 20261214-main-artifact-drift.

- A02 read-only audit: readiness mode=mock is hard-coded/default and not a provider-connectivity check. Historical evidence 24Social 357/77 with 0/357 explicit THB+rate-unit; Main snapshot 339/75. Historical 24term 62 games/662 packages, 36 pending. No current provider call/key access; active worker secret mount/connectivity NOT RECHECKED. Keep provider orders disabled.

- QA 18015 Browser Social route shows candidate UI: visible search/category filter despite zero published; import stats hidden; catalog-only / no orders. Service worker “new update” banner was left untouched. Main still serves older hash/sync-only state.
