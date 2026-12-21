# SocialOne V49 Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the SocialOne Marketplace Version 49 handoff as a working Vue frontend with 110 canonical screens, complete mock interactions, local assets, and evidence-backed QA.

**Architecture:** Extend the existing Vue 3 preview workspace instead of replacing the production application. A typed canonical registry maps screen IDs 1–110 to reusable market, customer, content, status, and admin renderers; shared mock repositories own all mutable demo state and isolate every action from backend APIs.

**Tech Stack:** Vue 3, TypeScript, Vite, Pinia, Vue Router, Vitest, Vue Test Utils, existing CSS/design tokens.

**Spec:** `zip/socialone-handoff-v49/START_HERE.md`, `zip/socialone-handoff-v49/CODEX_FRONTEND_INSTRUCTIONS.md`, and `zip/socialone-handoff-v49/docs/01_PRODUCT_AND_FEATURES.md` through `08_DATA_AND_STATE_CONTRACT.md`.

## Global Constraints

- Frontend files only: `frontend/**` and frontend-specific documentation/evidence.
- No backend, database, provider, infrastructure, deployment, credential, or real transaction changes.
- Preserve all 110 canonical IDs, 77 user screens and 33 admin screens, plus the existing inline preview contexts.
- Use local V49 assets and mark all financial, catalog, fulfillment, and identity data as simulated.
- Support Light/Dark and responsive layouts without page-level horizontal overflow.
- Primary actions use sapphire blue; orange `#FF7B2C` remains a restrained brand accent.

## Review Focus

- Repeated checkout/social submit must not create duplicate orders or wallet debits.
- Invalid phone, UID, URL, recipient, upload, and insufficient balance states must block submission with accessible feedback.
- Dialogs, drawers, filters, and carousels must work by keyboard, touch-sized controls, Escape, and reduced motion.
- All 110 canonical deep links must resolve to the intended renderer and preserve the selected theme.
- Mobile/tablet boundary widths 640/641, 960/961, and 1180/1181 must not overflow or hide reachable actions.

---

### Task 1: Canonical screen registry and review navigation

**Files:**
- Create: `frontend/src/v49/screen-registry.ts`
- Create: `frontend/src/v49/V49Review.vue`
- Modify: `frontend/src/app-factory.ts`
- Modify: `frontend/src/preview/PreviewExperience.vue`
- Test: `frontend/tests/v49-screen-registry.test.ts`

**Interfaces:**
- Produces `v49Screens`, `v49Screen(id)`, and canonical `/preview/v49/:screenId` deep links.
- Consumed by every later V49 renderer and QA inventory.

- [x] Write registry tests for exactly 110 unique IDs, 77 user/33 admin roles, valid renderer targets, and all deep links.
- [x] Run the focused test and observe RED.
- [x] Implement the typed registry, route records, screen selection, and review index.
- [x] Run the focused test and observe GREEN.

### Task 2: Shared frontend-only mock repositories

**Files:**
- Create: `frontend/src/v49/types.ts`
- Create: `frontend/src/v49/mock-repositories.ts`
- Create: `frontend/src/v49/mock-store.ts`
- Test: `frontend/tests/v49-mock-repositories.test.ts`

**Interfaces:**
- Produces deterministic catalog, order, wallet, activity, support, profile, and admin repositories.
- Uses integer satang and idempotency keys; exposes reset/error/empty/offline/permission fixtures.

- [x] Write failing tests for atomic wallet debit, duplicate prevention, cart/checkout, support attachment metadata, state reset, and validation failures.
- [x] Implement typed repositories and Pinia-backed fixture state with no network requests.
- [x] Run the focused test and observe GREEN.

### Task 3: Seven markets and commerce workflows

**Files:**
- Create: `frontend/src/v49/V49UtilityMarket.vue`
- Create: `frontend/src/v49/V49WorkflowScreen.vue`
- Modify: `frontend/src/preview/market-data.ts`
- Modify: `frontend/src/preview/PreviewExperience.vue`
- Modify: existing preview market/customer components where the canonical flow needs a real action.
- Copy: approved local assets from `zip/socialone-handoff-v49/mockup-v49/dist/assets/` into `frontend/src/assets/v49/`.
- Test: `frontend/tests/v49-market-workflows.test.ts`

**Interfaces:**
- Consumes Task 2 repositories.
- Produces working game, social, account, gear, membership, mobile, and prepaid flows for canonical screens 6–28 and 107–108.

- [x] Write failing tests for mobile 10-digit validation, prepaid mock-code delivery, membership recipient, social multi-link total, game UID/package review, cart and receipt timing.
- [x] Implement market screens, reusable forms, status/tracking/receipt states, and local assets.
- [x] Run focused tests and observe GREEN.

### Task 4: Customer, content, system, and admin canonical screens

**Files:**
- Create: `frontend/src/v49/V49CanonicalScreen.vue`
- Create: `frontend/src/v49/V49StatusScreen.vue`
- Modify: `frontend/src/preview/customer-data.ts`
- Modify: `frontend/src/preview/admin-data.ts`
- Modify: `frontend/src/preview/content-data.ts`
- Modify: `frontend/src/preview/PreviewCustomer.vue`
- Modify: `frontend/src/preview/PreviewAdmin.vue`
- Test: `frontend/tests/v49-canonical-actions.test.ts`

**Interfaces:**
- Consumes Tasks 1–3 registry and repositories.
- Produces distinct actionable views for screens 1–5, 29–106, and 109–110.

- [ ] Write failing route/action tests for auth states, customer portal, support upload, policies/content, system states, CRUD, publish/stock/fulfillment, and role/permission behavior.
- [ ] Implement reusable canonical and admin renderers with accessible forms/dialogs/status feedback.
- [ ] Run focused tests and observe GREEN.

### Task 5: V49 design, responsive QA, and handoff evidence

**Files:**
- Create: `frontend/src/v49/v49.css`
- Create: `frontend/V49_FRONTEND_README.md`
- Create: `frontend/V49_ROUTE_MATRIX.md`
- Create: `frontend/V49_QA_REPORT.md`
- Modify: `frontend/src/preview/PreviewShell.vue`
- Modify: `frontend/src/preview/preview.css`
- Test: `frontend/tests/v49-design-contract.test.ts`

**Interfaces:**
- Consumes every preceding task.
- Produces design tokens, UI Review controls, route matrix, run instructions, and measured QA results.

- [ ] Write design-contract tests for V49 tokens, navigation labels, responsive boundaries, focus/reduced-motion rules, and 110 review links.
- [ ] Implement the Calm Sapphire V49 layer and UI Review controls.
- [ ] Run focused tests, full frontend tests, lint, typecheck, client build, and SSR build.
- [ ] Run available browser route/action/responsive checks and record exact evidence and limitations.
- [ ] Verify `git diff --check` and confirm no prohibited path changed.

## Final Checks

- [ ] `pnpm --dir frontend test`
- [ ] `pnpm --dir frontend lint`
- [ ] `pnpm --dir frontend typecheck`
- [ ] `pnpm --dir frontend build`
- [ ] `pnpm --dir frontend build:ssr`
- [ ] Every changed tracked path is under `frontend/` or this plan/checkpoint documentation.
- [ ] Report mock/frontend acceptance separately from backend/production readiness.
