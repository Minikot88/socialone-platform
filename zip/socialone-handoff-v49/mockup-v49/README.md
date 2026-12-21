# SocialOne — extensible mockup
106 canonical screens in `dist/screens.js`; responsive shell and CSS remain independent of features.
- Add a screen to the register and group; use a renderer by screen type or extend the shared view renderer.
- `mock-store.js`: versioned local state; named data collections, record adapter, orders, transactions, activity log.
- `mock-actions.js`: central action registry, shared modal and form handling, screen-level feature adapters. Add a handler with register(key, fn), use data-action="key:argument" in the view. Data does not leave the browser; no live credentials, payments, provider requests, external seller messaging or uploads.
- `motion.js` and `motion.css`: shared animation, reduced-motion, scroll progress and route transitions.
- `ui-review.html`: responsive layout and action QA. `?qa=1` isolates tests in memory. QA clicks main controls on 106 routes in each device, plus shared storefront/admin shell; output includes any exceptions. File pickers and disabled elements are excluded.
- Production integration should replace the local adapter with a real API service, authentication/authorization, server-side validation, transaction protocol, audit and storage. Do not make the mock payment adapter real.
- The deployed page loads one bundle to avoid separate script versions being served by the cache. Edit the individual source files, then run `node scripts/build-bundle.mjs` to regenerate the bundle before publishing; bump the bundle filename and review version query when changing the deployment.

- `compact.css`: shared density and control sizing tokens, including flex-safe classified actions; preserve responsive touch targets. Social desk is a compact direct-entry mock form (no helper or URL-checker panels).

### UI Review regression (local only)
For a browser-side geometry and link regression of the review page itself, copy
`scripts/review-viewport-qa.html` to `dist/_review-viewport-qa.html` in a
local checkout and open it through the local preview. It checks 390/1280 px,
the three native select controls, and 106 screen links in both themes. Inspect
the text visually in WebKit as well: geometry alone cannot prove glyph painting.
Remove the temporary dist file before publishing.
