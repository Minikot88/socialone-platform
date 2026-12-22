# SocialOne Marketplace V49 — Frontend handoff

This implementation adds the Version 49 canonical review surface to the existing Vue 3 application. It is deliberately frontend-only: catalog, wallet, orders, support tickets, permissions, system states, and administration actions use deterministic local mock repositories and do not call provider or production mutation APIs.

## Start locally

Requirements: Node.js compatible with the existing repository and pnpm 11.25.0.

```sh
pnpm --dir frontend install
pnpm --dir frontend dev:v49
```

Open <http://127.0.0.1:5173/v4/> for the local mock storefront, or <http://127.0.0.1:5173/v4/preview/v49> for the 110-screen index. A specific screen is available at `/v4/preview/v49/:screenId`. The `v49` development mode redirects the root to the mock storefront. Normal application routing remains unchanged.

## Test and build

```sh
pnpm --dir frontend test
pnpm --dir frontend lint
pnpm --dir frontend typecheck
pnpm --dir frontend build
pnpm --dir frontend build:ssr
pnpm --dir frontend v49:matrix
```

The generated [route matrix](./V49_ROUTE_MATRIX.md) is checked against both the verified handoff inventory and the typed frontend registry and refuses to generate unless each contains exactly 110 entries.

## Architecture

- `src/v49/screen-registry.ts` owns canonical IDs, roles, deep links, and workflow targets.
- `src/v49/mock-repositories.ts` isolates deterministic frontend data and mutable demo actions from components.
- `src/v49/V49Review.vue` is the searchable 110-screen review index.
- `src/v49/V49CanonicalScreen.vue` selects reusable market, utility, status, customer/content, support, and admin renderers.
- `src/v49/v49.css` supplies the shared light/dark tokens, focus treatment, touch-size controls, and reduced-motion contract.
- `src/assets/v49/` contains the local artwork used by these views. No remote artwork is hotlinked.

Wallet values use integer satang. Checkout and social request actions use request IDs for duplicate prevention. Mobile numbers, UID, content URLs, membership recipient emails, and support attachment metadata are validated in the frontend. Mock prepaid orders never reveal a usable code.

## Safety boundary

This frontend is an acceptance and integration candidate, not evidence that backend/provider/payment production readiness has been achieved. It does not enable real payments, provider fulfillment, database writes, infrastructure changes, or deployments. Any future real adapter must implement the repository interfaces without moving credentials or provider calls into the browser.

See [V49_QA_REPORT.md](./V49_QA_REPORT.md) for the exact checks run in this checkout and any remaining limitations.

The latest local acceptance evidence is linked in [screen](./V49_SCREEN_ACCEPTANCE.md), [action](./V49_ACTION_ACCEPTANCE.md), and [responsive](./V49_RESPONSIVE_ACCEPTANCE.md) matrices. Mock state is shared across navigation and resets on a full page reload.
