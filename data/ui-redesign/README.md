# SocialOne UI/UX redesign — local review

**Review date:** 10 December 2026  
**Status:** Partial implementation; full-site acceptance is not complete.

## What changed

- Expanded the shared Electric Blue design tokens, dark theme, spacing, surface, focus, motion and RTL rules in `frontend/src/styles.css`.
- Updated shared header search and breadcrumbs, and wired global search queries into storefront results.
- Applied shared page, commerce, wallet, customer portal, editorial, catalog and admin workspace styling across the existing Vue pages.
- Added `SearchBreadcrumbs.vue` for the shared route breadcrumb component.
- Captured 40 route views and four additional variants (light, dark, 390px mobile and Arabic RTL) from the local Vite preview. The capture manifest is [browser-capture-results.json](browser-capture-results.json).

The current local source is Vue 3 with Tailwind CSS and the existing shadcn-vue component setup. This work adapts the present components; it does not claim a complete replacement component library.

## Screenshots

### After

![Storefront light](after/storefront-light-1440.png)

![Storefront dark](after/storefront-dark-1440.png)

![Storefront mobile](after/storefront-mobile-390.png)

![Storefront Arabic RTL](after/storefront-arabic-rtl-1440.png)

![Login](after/login-1440.png)

![Admin route while logged out](after/admin-workspace-1440.png)

The admin screenshot shows the login gate, not an authenticated admin workspace. Customer-only pages likewise show the login gate when not signed in.

### Before reference captures

Files in [before](before/) are pre-existing legacy reference screenshots copied from `data/theme-ui/before/`. They are not a matching capture of the Vue V4 candidate immediately before these edits, so do not treat them as a pixel-comparable before/after pair.

## Browser coverage and limits

- Captured 39 Thai routes plus the Arabic storefront route; four extra storefront variants were captured separately.
- Arabic document reports `lang="ar"` and `dir="rtl"`.
- Browser capture reported no uncaught page errors. This only confirms client rendering; it does not mean page data loaded successfully.
- Twelve protected customer/admin views are login-gated. The V4 candidate at `127.0.0.1:18014` and its API were unavailable, so authenticated customer, checkout, wallet transaction and admin data flows could not be inspected.
- The route manifest records visible API/content error alerts on 9 routes. API-backed content is unavailable across the captured preview. These are surfaced as errors/empty states rather than presented as successful product data.
- Global header search was exercised in the browser: the query propagated to the storefront results. Results stayed empty because the API was unavailable.
- Mobile screenshots cover the 390px storefront and expanded menu. This is not a full device/assistive-technology compatibility audit.

## Assets and content

No approved game-cover or product-image assets, attribution records, or licensed catalog feed were found for this project. Existing PNG files under `data/reference-ui-screenshots` and `data/theme-ui` are screenshots of application screens, not licensed game/product artwork. Accordingly, no game or product artwork was invented or represented as licensed. Actual game covers, products, news imagery and skin artwork remain blocked on approved source assets and rights metadata.

## Local checks

| Check | Result |
| --- | --- |
| `pnpm build` (includes Vue type check) | PASS |
| `pnpm lint` | PASS |
| `pnpm test` | PASS — 24 tests across 3 files |
| Playwright local route capture | PASS for rendering; 40 routes in manifest, with the API/login limits above |
| Authenticated customer, checkout, wallet and admin browser flows | NOT VERIFIED — local V4/API unavailable and no authenticated session |
| Licensed game/product art | NOT VERIFIED — zero approved images in current project checkpoint |

## Remaining work

1. Start the authorized V4 local candidate/API or provide the supported local test fixture/session, then inspect every protected customer and admin page in authenticated state.
2. Recheck checkout, wallet, loading/error/empty/success states and admin interactions against working test data.
3. Supply approved game-cover/product/news/skin assets with source and license/attribution metadata; apply them to their actual catalog data.
4. Review long translated strings, Arabic RTL, keyboard/focus behavior and responsive layouts across the full route set, then replace the legacy references with a true V4 before capture if a 1:1 comparison is needed.

The redesign is intentionally reported as **partial** until those checks and asset prerequisites are met.

