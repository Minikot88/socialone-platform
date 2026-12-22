# SocialOne Marketplace V49 — Frontend QA report

Evidence date: 21 December 2026 (Asia/Bangkok)

Scope: frontend mock/adapters and canonical review surface only

Candidate branch: `codex/socialone-v49-frontend`

## Acceptance summary

The V49 frontend candidate passes the checks executed in this checkout for all 110 canonical routes, the shared mock repositories, the seven market entry points, user/system renderers, and all 33 administration IDs. This is not backend, provider, payment, infrastructure, or production-readiness acceptance.

| Check | Result | Evidence |
|---|---:|---|
| Handoff file integrity | PASS | 149/149 files matched `MANIFEST.sha256` before implementation |
| Canonical registry | PASS | 110 unique IDs; 77 user and 33 admin; generated route matrix contains 110 rows |
| Full Vitest suite | PASS | 146 files, 1,119 tests, 0 failed |
| Canonical action matrix | PASS | 87 parameterized cases covering CRUD/publish on every admin ID, primary user actions, status recovery, and shared search |
| ESLint | PASS | exit 0, zero warnings allowed |
| TypeScript/Vue type-check | PASS | `vue-tsc --noEmit`, exit 0 |
| Client production build | PASS | Vite transformed 3,718 modules, exit 0 |
| SSR production build | PASS | Vite transformed 1,963 modules, exit 0 |
| Browser layout matrix | PASS | 110 routes × 17 viewports × Light/Dark = 3,740 cases; 0 failures; 0 runtime errors |
| Browser action scenarios | PASS | 9/9 representative end-to-end frontend scenarios |
| Reduced motion | PASS | Chrome emulation confirmed the media query and CSS contract |
| Frontend-only boundary | PASS | implementation paths are under `frontend/` plus project-local planning/checkpoint evidence; no backend/database/provider/infra source was changed |

The jsdom suite emits the repository's existing optional `HTMLCanvasElement.getContext()` notice because `@napi-rs/canvas` is not installed. It does not fail a test and no dependency was added solely to silence it.

## Browser layout matrix

The reproducible runner is `scripts/v49-browser-qa.mjs`. It launches the locally installed Chrome in headless mode, connects only to the loopback Vite server, and checks each canonical route for:

- the requested canonical ID and heading;
- the selected Light/Dark theme;
- at least one reachable control;
- exact emulated viewport width;
- absence of page-level horizontal overflow;
- uncaught runtime exceptions.

Viewports: 320×720, 360×800, 390×844, 430×932, 640×900, 641×900, 768×1024, 820×1024, 844×390, 960×720, 961×720, 1024×768, 1180×820, 1181×820, 1440×900, 1920×1080, and 2560×1440.

Machine-readable result: [v49-browser-qa.json](./qa-artifacts/v49-browser-qa.json)

## Browser action evidence

All nine scenarios passed in a real browser runtime:

1. Theme toggle and local persistence.
2. Mobile 10-digit validation followed by a pending mock order with no usable code.
3. Empty game UID rejection followed by add-to-cart.
4. Social request creation with repeated-submit prevention and a single mock wallet debit message.
5. Support ticket creation with attachment basename and attached status.
6. Admin create, publish, and confirmed delete (edit is covered on every admin ID by the unit action matrix).
7. Offline retry state.
8. Invalid canonical route failing closed.
9. UI Review filtering to exactly 33 admin routes.

## Visual samples

- [Homepage · Light · 1440×900](./qa-artifacts/v49-screen-1-light-1440x900.png)
- [Mobile recharge · Light · 390×844](./qa-artifacts/v49-screen-107-light-390x844.png)
- [Prepaid administration · Dark · 820×1024](./qa-artifacts/v49-screen-110-dark-820x1024.png)

## Scope limits and remaining verification

- Chrome was available and tested. Firefox and WebKit were not available in the local runtime, so cross-engine acceptance remains `NOT_RUN`.
- Three representative screenshots were inspected; this run did not retain a screenshot for every one of the 3,740 layout cases.
- The twelve inline-admin contexts remain reusable variants inside existing workflow views, not additional canonical IDs. They are not counted in the 110-route layout matrix.
- Real devices, sustained animation smoothness/FPS, production network conditions, real authentication, real payments, provider fulfillment, and backend contracts remain outside this frontend-only task and were not claimed as passed.
- All catalog, wallet, order, support, permission, prepaid-code, and financial values in V49 are deterministic mock data. They are not proof of a real offer, stock, transaction, or fulfillment.

## Reproduction

```sh
pnpm --dir frontend test
pnpm --dir frontend lint
pnpm --dir frontend typecheck
pnpm --dir frontend build
pnpm --dir frontend build:ssr
pnpm --dir frontend v49:matrix

# In one terminal
pnpm --dir frontend dev --host 127.0.0.1

# In another terminal, with Chrome/Chromium installed
pnpm --dir frontend qa:v49-browser -- http://127.0.0.1:5173/v4/preview/v49
```
