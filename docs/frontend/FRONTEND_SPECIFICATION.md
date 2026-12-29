# Frontend Specification

## V49 appearance

Use the original V49 Light appearance by default. The measured base canvas is
`#F2F5FA`, and the homepage adds the gradients from the reference CSS.
Dark Mode is available through the explicit user toggle and persists across reloads.
Retain approved V49 artwork. Start in Light even when
the operating system prefers dark. Preserve a visitor's explicit
Light or Dark choice across navigation and reloads. Discard the old automatic
system choice before first paint. Check both storefront and Admin in fresh
and returning sessions. Screen captures alone do not establish visual parity.

Target: Nuxt 4, Vue 3, TypeScript, Vite, Tailwind CSS, shadcn-vue patterns with Reka UI, Pinia, TanStack Query, Zod, VeeValidate, VueUse, Motion for Vue, Nuxt Image, Nuxt i18n and PWA.

Use Nuxt file routes under `frontend/app/pages`. Compose features under `frontend/app/features`; keep API calls behind the shared `@socialone/api-client`. The frontend must use SocialOne APIs only, never contact Provider APIs or PostgreSQL directly. V49 screen and action inventories remain the source of truth for future screen mapping and acceptance.

Phase 09 implementation status: **110/110 SCREEN SURFACES; FULL ACCEPTANCE PARTIAL**. All 77 customer and 33 admin screen IDs have route/state surfaces. Loyalty, referral, check-in, SEO and Legal APIs are connected to the additive Prisma migration. Customer membership routes show persisted account and transaction state and remain gated by inactive programs or feature flags. Admin #93 manages Loyalty programs and tiers. A permitted administrator can preview a tier change for one existing account and confirm it when the program has an approved minimum-points rule. Qualification starts disabled. Admin #96 manages language and SEO metadata plus Legal documents and versioned draft content. Publishing a Legal version requires an effective time and explicit confirmation. Enabling the public route requires an effective published version. Legal source copy is not seeded. Other protected admin surfaces include order detail (#74), stored affiliate offers (#87), and media metadata (#95). Draft Catalog editing uses the existing permission-protected audited PATCH API.

The canonical inventory remains authoritative: implementation surface is not full screen/action acceptance. A native Playwright run exercised targeted public/protected/read-only browser flows plus an SSR matrix for all 110 canonical screen IDs. In the latest run the 12 smoke tests and route surface test passed. The visual/semantic matrix completed across 110 IDs: 15 of 26 chunks passed and 11 exposed responsive overflow, unavailable-state heading semantics and visible controls outside the viewport. Visual and accessibility acceptance remains partial. Complete Action Inventory mapping, authenticated admin CRUD/inline editing, permission/audit mutation evidence, automated accessibility, screenshot comparison and every viewport/theme combination remain **NOT_RUN** or incomplete. Payment and provider purchase stay disabled; provider costs, credentials, staged ADS4U data and unpublished drafts are not exposed publicly.

Future implementation must preserve canonical V49 screen/action IDs, use real API responses or honest empty/disabled/error states, keep authentication and authorization authoritative in NestJS, retain accessible labels/focus and mobile layouts, and use test fixtures only in automated test environments.
