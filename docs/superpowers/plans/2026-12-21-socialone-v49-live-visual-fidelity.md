# SocialOne V49 Live Visual Fidelity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Vue frontend on `codex/socialone-v49-frontend` visually and behaviorally match the published SocialOne Marketplace Version 49 across all 110 user/admin screens without changing backend or infrastructure.

**Architecture:** Treat the published live site as the visual source of truth and the verified handoff assets/source as the implementation reference. Canonical V49 routes will render the existing Vue workflow components directly; a Chrome/pixelmatch harness will capture deterministic live/local viewport screenshots and report mismatch scores without embedding or copying the static mockup application.

**Tech Stack:** Vue 3, TypeScript, Vite, Pinia, Vue Router, Vitest, Chrome DevTools Protocol, PNGJS, pixelmatch, local V49 assets.

**Spec:** `https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/`, `zip/socialone-handoff-v49/START_HERE.md`, `zip/socialone-handoff-v49/CODEX_FRONTEND_INSTRUCTIONS.md`, and `zip/socialone-handoff-v49/docs/01_PRODUCT_AND_FEATURES.md` through `08_DATA_AND_STATE_CONTRACT.md`.

## Global Constraints

- Frontend only: no backend, database, provider API, infrastructure, deployment, authentication setting, credential, or real transaction changes.
- Keep the app and audit servers bound to `127.0.0.1`.
- Do not iframe, vend, or execute the published static mockup as the implementation.
- Use the live website for visual evidence; use local handoff source/assets only to implement and stabilize deterministic comparisons.
- Preserve 110 canonical IDs, 77 user and 33 admin, and map every canonical route to a real Vue workflow.
- Compare Desktop 1440×900, Tablet 820×1024, and Mobile 390×844 in Light and Dark for all 110 routes (660 live/local pairs).
- Orange `#FF7B2C` remains the restrained brand accent; sapphire/ink are primary UI colors.

## Review Focus

- Live page state is deterministic: freeze carousel/motion, disable caret, set route/theme before capture, and wait for fonts/images.
- Browser comparison never reports a pass solely because a route exists; it records pixel mismatch plus structural/action metadata.
- Canonical wrappers do not duplicate app bars, headings, or theme controls around the real workflow.
- Mobile navigation, drawer/dialog focus, tables, and form actions remain reachable after shell restyling.
- Admin and user themes share tokens but retain their distinct information density and navigation.

---

### Task 1: Reproducible live/local visual audit harness

**Files:**
- Create: `frontend/scripts/v49-live-visual-audit.mjs`
- Create: `frontend/tests/v49-visual-audit-contract.test.ts`
- Modify: `frontend/package.json`
- Modify: `pnpm-lock.yaml`

**Interfaces:**
- Consumes: `v49Screens` route registry, live hash routes `#1..#110`, local workflow targets, Chrome.
- Produces: `qa-artifacts/v49-live-visual/baseline.json`, per-case mismatch metrics, representative before/local/diff PNGs.

- [x] Write a failing contract test for exactly 110 mapped screens, three viewport presets, two themes, deterministic capture CSS, pixel mismatch, and no production credential/network mutation.
- [x] Run `pnpm --dir frontend exec vitest run tests/v49-visual-audit-contract.test.ts` and observe RED.
- [x] Add `pixelmatch` and `pngjs` as frontend dev dependencies.
- [x] Implement Chrome CDP capture for live/local pairs, theme/route setup, font/image settling, deterministic CSS injection, pixel comparison, structural metadata, and failure artifact retention.
- [x] Capture the 660-pair Before baseline and commit the JSON plus representative images, not all transient screenshots.

### Task 2: Shared shell and design-token fidelity

**Files:**
- Modify: `frontend/src/preview/PreviewShell.vue`
- Modify: `frontend/src/preview/preview.css`
- Modify: `frontend/src/preview/preview-i18n.ts`
- Copy: approved logo/hero/icon assets into `frontend/src/assets/v49/` as needed.
- Test: `frontend/tests/preview-shell.test.ts`
- Test: `frontend/tests/v49-design-contract.test.ts`

**Interfaces:**
- Consumes: live header/navigation/sidebar/bottom-nav tokens and local V49 assets.
- Produces: one reusable light/dark responsive shell for every user/admin workflow.

- [x] Add failing tests for the dark ink app bar, exact brand asset, primary navigation order, admin entry, responsive menu, theme persistence, and absence of the repeated sandbox banner in V49 canonical mode.
- [x] Implement live-matching typography, colors, spacing, icon treatment, app bar, market navigation, footer, drawer/sidebar, and mobile bottom navigation.
- [x] Verify keyboard focus, Escape, 44px targets, 390/820/1440 layouts, Light/Dark, and affected existing shell tests.
- [x] Re-run visual audit for shell-dominant pages 1, 6, 29, 36, 72, 107, and 110.

### Task 3: Canonical routes render real Vue workflows

**Files:**
- Modify: `frontend/src/v49/V49CanonicalScreen.vue`
- Modify: `frontend/src/preview/PreviewExperience.vue`
- Modify: `frontend/src/app-factory.ts`
- Test: `frontend/tests/v49-canonical-actions.test.ts`
- Test: `frontend/tests/v49-canonical-matrix.test.ts`

**Interfaces:**
- Consumes: `V49Screen` registry entries and existing PreviewExperience renderers.
- Produces: `/preview/v49/:screenId` rendering the mapped workflow in-place with `data-canonical-screen`, without a duplicate QA shell.

- [ ] Add failing tests that canonical IDs 1–110 render their workflow component/content instead of the generic placeholder and preserve invalid-ID fail-closed behavior.
- [ ] Add optional canonical screen input to PreviewExperience and route its section/page without mutating the browser route.
- [ ] Replace generic canonical panels with the real PreviewExperience output and keep canonical QA markers non-visual.
- [ ] Verify all 110 routes, browser back/forward, theme persistence, and real action reachability.

### Task 4: Storefront and seven market fidelity (IDs 1–28, 107–108)

**Files:**
- Modify: `frontend/src/preview/PreviewContents.vue`
- Modify: `frontend/src/preview/PreviewMarkets.vue`
- Modify: `frontend/src/preview/PreviewSocial.vue`
- Modify: `frontend/src/components/GameAccountClassifieds.vue`
- Modify: `frontend/src/components/MembershipWorkspace.vue`
- Modify: `frontend/src/v49/V49UtilityMarket.vue`
- Modify: `frontend/src/preview/market-data.ts`
- Modify: `frontend/src/preview/preview.css`
- Test: existing market/workflow tests plus new visual-contract assertions.

**Interfaces:**
- Consumes: shared shell/tokens, catalog mock repositories, approved live assets.
- Produces: live-matching homepage, activities, game, social, account, gear, membership, mobile, and prepaid views/actions.

- [ ] Add failing assertions for live hero/copy, seven category cards, activity carousel, catalog/detail layouts, form fields, summaries, validation, modal lifecycle, and mock transaction notices.
- [ ] Implement the exact live layout/copy/asset composition using reusable Vue components and existing typed mock repositories.
- [ ] Run focused unit/action tests and the 204-case market visual subset (34 IDs × 3 viewports × 2 themes).

### Task 5: Auth, customer, commerce, content, support, and system fidelity (IDs 29–71, 103–106)

**Files:**
- Modify: `frontend/src/preview/PreviewAuthSecurity.vue`
- Modify: `frontend/src/preview/PreviewCustomer.vue`
- Modify: `frontend/src/preview/PreviewContents.vue`
- Modify: `frontend/src/account/MyAccount.vue`
- Modify: supporting preview data/copy files.
- Test: existing customer/auth/support tests plus new fidelity assertions.

**Interfaces:**
- Consumes: shared shell/tokens and V49 mock repositories.
- Produces: distinct live-matching user portal/content/status views and working forms/actions.

- [ ] Add failing assertions for each renderer family, its live fields, status copy, tables/cards, attachment metadata, and negative states.
- [ ] Implement fidelity fixes without enabling real authentication, payment, or network mutations.
- [ ] Run focused action tests and the 282-case user/content visual subset (47 IDs × 3 viewports × 2 themes).

### Task 6: Admin fidelity and density (IDs 72–102, 109–110)

**Files:**
- Modify: `frontend/src/preview/PreviewAdmin.vue`
- Modify: `frontend/src/preview/admin-data.ts`
- Modify: `frontend/src/preview/preview.css`
- Test: existing admin tests and `frontend/tests/v49-canonical-matrix.test.ts`.

**Interfaces:**
- Consumes: shared shell/tokens, admin screen metadata, shared mock catalog state.
- Produces: live-matching admin sidebar, toolbar, cards, tables, forms/modals, permissions, CRUD/publish/stock/fulfillment states.

- [ ] Add failing assertions for admin navigation groups, page-specific columns/fields, density, modal lifecycle, destructive confirmation, provider read-only copy, and finance fixture labels.
- [ ] Implement the admin renderers and responsive table/card reflow without backend/provider calls.
- [ ] Run CRUD/action matrix on all 33 admin IDs and the 198-case admin visual subset.

### Task 7: Final visual regression, evidence, and localhost handoff

**Files:**
- Modify: `frontend/V49_QA_REPORT.md`
- Create: `frontend/V49_LIVE_VISUAL_REPORT.md`
- Update: `frontend/qa-artifacts/v49-live-visual/after.json` and representative before/after/diff images.

**Interfaces:**
- Consumes: Tasks 1–6 and the frozen live/local capture settings.
- Produces: final evidence, remaining mismatch list, reproducible commands, and an open loopback localhost for boss review.

- [ ] Run full test, lint, typecheck, client build, and SSR build.
- [ ] Run all 660 live/local visual pairs and compare Before vs After mismatch distributions.
- [ ] Run the 110-screen action matrix and representative browser workflows in both themes.
- [ ] Inspect retained before/after/diff images; fix regressions and rerun affected subsets.
- [ ] Verify `git diff --check`, frontend-only paths, no external write/provider action, and no merge into main.
- [ ] Commit the visual-fidelity changes on `codex/socialone-v49-frontend`, start Vite on `127.0.0.1`, leave it running, and report the review URL plus evidence and explicit limitations.
