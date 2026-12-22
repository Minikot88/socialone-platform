# SocialOne real frontend acceptance — 2026-12-22

**Status: PARTIAL.** Work is on the main Vue application under /v4/, with existing API-backed routes retained. The V49 preview remains a legacy reference and is excluded from current application acceptance.

## Implementation

- Updated the shared header logo, favicon and storefront hero with delivered SocialOne assets.
- Added /mobile-topup, /prepaid-cards, /utilities/cart, /admin/mobile-topup and /admin/prepaid-cards to the main router. Utility catalog changes share the local repository and persist across reloads.
- Added an opt-in local frontend adapter for public catalog data, simulated identity, profile, wishlist, notifications and game quote/order/history. The normal application uses the existing HTTP API by default. Local game orders store a masked identifier and a request reference, never a password.
- The existing Pinia mock repository validates persisted snapshots. Local customer, game-order and theme data use separate QA storage keys. Free-form cart notes and attachment contents are excluded from persisted snapshots.

## Run locally

From the project root in PowerShell

    Set-Location frontend
    $env:VITE_LOCAL_FRONTEND = '1'
    .\node_modules\.bin\vite.cmd --host 127.0.0.1 --port 5175 --strictPort

Open http://127.0.0.1:5175/v4/. The local test role selector is available only with this flag. Remove the environment variable before starting the normal API-connected application. Unsupported local API operations return an error without contacting external services.

## Evidence

TypeScript and ESLint passed. Both normal and local client builds passed. Vitest passed 1,141 tests in 152 files. The main-application browser workflow suite passed 18/18 scenarios across Chromium, Firefox and WebKit. It covers utility admin publication, mobile checkout and persistence, game quote/order/history, profile, wishlist and notifications, and keyboard focus with an axe scan of prepaid cards. The axe check excludes serious and critical findings only for that tested page.

See [screen](V49_SCREEN_ACCEPTANCE.md), [action](V49_ACTION_ACCEPTANCE.md), [responsive](V49_RESPONSIVE_ACCEPTANCE.md) and [workflow evidence](qa-artifacts/real-application-20261222/workflows.json).

## Reference and visual limitations

The published reference homepage, UI Review and regression report were opened, and the available handoff source and image collections were inspected. SocialOne_Preferred_Design_References.zip was not found. The approved visual-reference archive and extracted image folders were available. The homepage and selected mobile screens were visually inspected in the actual application. Full side-by-side visual acceptance of all 110 canonical screens remains outstanding.

## Remaining work

The screen-to-route list contains candidates, not completed screen parity. The full action inventory, modal and workflow coverage, all 110 visual comparisons, comprehensive accessibility, animation and reduced-motion testing remain unverified. Several existing API-backed features are unavailable in the local adapter and require the existing backend for complete integration testing. No real payments, provider requests or deployment were performed. Backend, database and infrastructure are outside this change.

## Verification detail

The actual application layout run passed 2,958 of 2,958 checks across 29 route variants, 17 sizes, two themes and three engines. The requested 11,220 canonical checks were not completed. Layout checks are limited to heading, theme, overflow and loaded image errors. Console errors were zero in this run.

Six browser scenarios passed on each engine. The reduced-motion check verifies the computed hero transition after a theme change and reload. The accessibility scan covered the prepaid page and rejected serious or critical axe findings. Full accessibility and animation acceptance remain open.

Before this change, the utility screens were available through the legacy V49 workflow and the standard app lacked their routes. They now use the main application shell and shared local repository. The initial browser workflow checks exposed navigation and save races in the test harness. The final suite waits for visible results before refreshing.

The application uses Vue Router, Pinia, shared components and the existing HTTP service layer. The local adapter is explicitly enabled for loopback testing and returns errors for unsupported operations. Utility administration is gated by the local admin role and catalog/publish permissions in the UI. Production authorization remains the responsibility of the existing backend.

Changed paths are listed in [changed-files.txt](qa-artifacts/real-application-20261222/changed-files.txt). The baseline is 6900493343cb4bcdfb0f0124589e901100f184e0. The final local commit SHA is reported separately after committing.
