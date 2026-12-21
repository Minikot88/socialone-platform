# 07 — Source map

## Exact deployed reference
The mockup-v49 directory is copied from published Git commit b935b810d0b84697acc1374c58a6103874d5f6eb (Version 49); keep it as an immutable visual/behavioral baseline. Open dist via local HTTP server per START_HERE. UI Review is dist/ui-review.html, with a friendly /ui-review route on the original host. The original README may describe an earlier 106-screen version; screens.js defines 110 in V49.

- dist/screens.js: canonical inventory (15 groups, 110 IDs).
- dist/app.js: base state, navigation, data, layout/view templates and handlers.
- dist/shell.js, cyber.js, motion.js, responsive.js: shell, look and interaction.
- dist/mock-store.js, mock-actions.js: local state and common interactions.
- dist/social-workspace.js, topup-checkout.js, order-flow.js, site-polish.js, search-ux.js: user workflows.
- dist/admin-v15.js: catalog CRUD, admin views, seed/schemas, inline admin, attachments/events and pricing.
- dist/owner-tools.js, commerce-ops.js: single-owner tools, pricing/sync, stock/fulfillment/provider fallback mock.
- dist/activities.js, activity-audit.js: activities, multi-market home surface and audit.
- dist/utility-services.js: #107–110 mobile recharge and prepaid cards, brand display and cart.
- dist/design-v49.css: most recent design correction; theme-v43.css and brand-v42.css are brand/theme overrides. Other CSS files remain required in original order.
- dist/socialone-app-v8.js through v12.js: generated bundles from historical stages. Active entry references v12 only; do not load all old bundles.
- scripts/build-bundle.mjs: concatenates bundle source inputs. Rebuild is not requested for this handoff; preserve original bundle for exact reference.
- dist/ui-review.html, review.js, layout-inspect.js, action-review.js, page-report.js, ux-review.js, regression-ticket.html/js, full-regression.html/js, activity-review.html/js, mock-qa.js: existing inspection/test interfaces and fixtures.
- scripts/review-viewport-qa.html: local QA helper.
- dist/assets and favicon.ico: bundled assets; historical asset changes remain in Git bundle.
- .openai hosting metadata: original site config reference only, no deployment requested.

## Exact entry load order

### CSS

- `style.css`
- `cyber.css`
- `fantasy.css?v=41`
- `shell.css?v=41`
- `motion.css?v=41`
- `responsive.css?v=41`
- `mock.css?v=23`
- `social-workspace.css?v=41`
- `compact.css?v=13`
- `balance.css?v=14.3`
- `admin-v15.css?v=41`
- `topup-checkout.css?v=20`
- `order-flow.css?v=37`
- `site-polish.css?v=36`
- `search-ux.css?v=20.2`
- `owner-tools.css?v=41`
- `activities.css?v=39`
- `commerce-ops.css?v=31`
- `listing-v40.css?v=40`
- `brand-v42.css?v=42`
- `theme-v43.css?v=43`
- `utility-services.css?v=48`
- `design-v49.css?v=49`

### JS

- `socialone-app-v12.js?v=49`
- `utility-services.js?v=46`
- `admin-v15.js?v=44`
- `owner-tools.js?v=31`
- `commerce-ops.js?v=31`
- `activities.js?v=40`
- `activity-audit.js?v=40`
