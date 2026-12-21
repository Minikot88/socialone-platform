# 08 — Frontend mock data and state contract

The shipped JS/seed is authoritative for current preview shapes; do not infer real provider APIs or databases. Adapt to existing Vue conventions if present. The real backend is outside this task. Create typed mock-only adapter(s), preserve stable IDs, central validation and clear status transitions, support deterministic fixture reset; do not embed real secrets or PII.

## Source-backed data anchors
- mock-store.js: key so-mock-v1; profile, settings, records, orders, transactions, tickets, requests, reports, messages, notifications, recent, audit, coupon, points, selection, session. Order has id, items (cloned), stage, paid, date; transaction includes ref, type, amount, time/status. Local mock only.
- app.js: state, catalogGames, gearData, membershipData, balances and selections. Read original for package sample values.
- admin-v15.js: catalogV1 indexed by canonical management ID, row shape _id/name/status/description/link plus schema-specific fields; eventCatalogV1, catalog seed and schemas. Active/published lifecycle is the source of User listing. Do not duplicate divergent datasets.
- utility-services.js: selected service/product/phone per #107/108; product catalog via #109/110; sale value via shared catalog; use same cart/order model. Prepaid delivery should not issue a real code.
- commerce-ops.js: membership duration, stockMode, stock, recipientType, productId, fulfillment status/days, mock provider compatibility; fallback by same category. Admin needs state transition tracking, never real provider credentials.
- owner-tools.js: ownerTools, mock providerStates/fallback/schedules and pricing settings; read source for full local schema.
- activities.js: same event catalog as Admin #92; event IDs, market, subject, type, name, photo, description, link, start/end, priority, status; coupon metadata is distinct from event poster visibility.
- mock-actions.js / order-flow.js / topup-checkout.js: checkout, order history, receipt, local wallet, auth validation and route lifecycle. Protect against repeated mock submit.
- Support: ticket ID, topic/body, attachment name/type/data where allowed; preserve status and timeline, simulate open/download using local file fixture, prevent unauthorized preview.
- Social: platform/category/service/rate, link list, quantity, computed charge, request ID, wallet before/after, audit. Currency should use integer satang in newly implemented frontend mock calculation and format THB. Check link validity, bounds, balance; no charge if invalid.
- Game top-up: stable game and package IDs, account/UID (or OpenID), server/zone as needed, received game amount/unit separate from price THB; keep UID private and show only necessary details.
- Settings: persist theme across pages and review/new tabs when applicable, persist favorite/notification/preferences as demo data. Use reduced motion preference.

## Adapter boundaries
Proposed TypeScript modules: CatalogRepository, OrderRepository, WalletRepository, ActivityRepository, SupportRepository, ProfileRepository, AdminRepository; implement in frontend/mock only, using fixture storage with explicit mock operation results, no network requirement. Names are suggestions, not pre-existing contracts. Use shared models/validation rather than duplicated component calculations. No live endpoint, no schema or server implementation. Preserve all design states from source even where backend behavior cannot be verified.

## Data/privacy
All seed accounts, product prices, payment status, promotional dates and branding illustrations are illustrative. UI implementation may represent realistic interactions using synthetic data but must not mislead or accept real transactions, credentials, wallet top-up or payment signals. Validate and sanitize inputs/URLs and attachments. Frontend role simulation is not authorization; enforce real rights only in future backend scope.
