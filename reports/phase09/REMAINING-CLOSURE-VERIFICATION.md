# Phase 09 remaining-work verification

## Catalog and read path

The protected provider preview now uses Prisma's PostgreSQL join strategy. A read-only, TLS-verified Aiven comparison returned identical serialized responses for both strategies across Rexzy's three systems, ADS4U and BYShop. It measured **7 SQL statements before and 2 after** per preview, including the count. These are direct service samples on one connection, not an HTTP p95 guarantee.

| Scope | Query strategy ms | Join strategy ms |
| --- | --- | --- |
| Rexzy games | 2,183 / 1,391 | 604 / 275 |
| Rexzy mobile | 16,870 / 1,625 | 2,057 / 1,174 |
| Rexzy prepaid | 1,002 / 2,074 | 526 / 169 |
| ADS4U | 760 / 574 | 445 / 180 |
| BYShop | 572 / 1,189 | 170 / 339 |

Rexzy's Admin list now requests a compact projection. Package details are fetched only when expanded and are paginated in groups of 25. A read-only comparison verified all 452 package projections across the first pages of the three systems.

| System | Full bytes | Compact bytes |
| --- | ---: | ---: |
| Game | 67,442 | 7,592 |
| Mobile | 277,807 | 4,923 |
| Prepaid | 27,129 | 6,250 |

The public markets endpoint uses a Redis read-through cache with a 30-second TTL and version invalidation after successful market writes. The local runtime returned the same empty public market list in 638 ms and 4 ms; Redis reported a hit and the cache key was present. Restricted previews bypass this cache. If Redis or invalidation fails, PostgreSQL remains authoritative and a previously cached public result can persist until its TTL.

Evidence hashes from this run

- Query comparison `a2bc8cafd80e0d32a864921ea977fd4720c372b62aec3b0466be7d8b799d4f1b`
- Compact comparison `841f3cce10df1d262c30f223a4b02bf6e3415f13af3f89e41be890f835009cb7`
- Game reconciliation `c29bd50dfb36c9a9d96f6401e43c539d8305669405662bd3c49e546f51bf51d7`

## Data and acceptance boundaries

The stored Rexzy snapshot has 74 products and 869 current packages, with 10 historical packages retained. Its product currency is recorded on all 74 products. No stored game-unit field was found in the inspected root or package metadata. All 502 mapped canonical game packages matched source names, amounts and costs. Their game currencies, verified inputs, retail prices and stock remain unconfirmed. No public rights are inferred from image references.

ADS4U has 4,478 current and 18 historical services. BYShop has 42 stored products and remains disabled for live API access. The total is 4,612 stored provider products/services. The canonical catalog remains unpublished. No provider sync, Aiven write, publication, payment, purchase, migration apply, push or deployment was performed.

Focused regression covers preview authorization and bounds, compact/detail parity, cache misses, hits, invalidation and fallback, plus the browser cases linked in the Master. Full authenticated CRUD and action inventory remain open where current evidence is incomplete. B-11 remains gated.

## Integrated regression

Backend Vitest passed 612 tests across 119 files. Backend build, Nuxt typecheck, frontend unit tests (36/36), and an isolated Nuxt production build passed. The integrated build passed 25 focused Chromium browser cases covering financial overview, packages, partners, service approval, profile, order history, notification expiry, legal pages, social history and SEO layout. These tests use synthetic responses and a guarded SSR process. They do not establish production writes or full role coverage.

An additional isolated Chromium/WebKit run passed 14/14 focused admin order and support cases, including one synthetic cancellation followed by a fresh read and one synthetic support reply followed by a refresh. Direct SSR navigation initially bypassed browser interception; the cancellation fixture was corrected to navigate from the mocked order list. Firefox could not start in the sandbox for this run. No live mutations were made.

The retained 80 historical action cases map to 52 curated screen/workflow groups, with five additional source-test references. These groups are not an atomic action denominator. The generated inventory now identifies 839 static candidates across 78 page sources. Full F-09/F-10 closure and authenticated visual acceptance remain unproven.

## Package reconciliation and follow-up

The [read-only package reconciliation](PROVIDER-PACKAGE-RECONCILIATION.json) checked all 869 current Rexzy packages. 853 have mappings and 16 do not: six game, three mobile and seven prepaid. No wrong-type mappings were found. 863 stored costs and currencies matched, six costs were absent, and none of the 863 had an explicit expiry. Input contracts were verified for 323, partial for 508 and verified as requiring no extra fields for 38. These counts do not establish game currency, retail price or stock.

All 4,478 current ADS4U services had a rate and valid quantity bounds, while their billing units and currencies remain unknown. The 18 historical services are excluded from those current counts. The aggregate-only verifier is `backend/scripts/reconcile-stored-provider-packages.mts`; it enforces a read-only transaction and never calls a provider. No mapping or publication was activated.

Follow-up fixes restore the actual mobile admin navigation opener on Escape, prevent stale customer support replies after navigating between tickets, and clear protected ticket content after a denied reply. Game detail now retains the selected game when it is outside the first navigation page and displays only returned game and server metadata. Unknown values remain explicit.

The latest guarded Chromium run passed 123 focused tests. The [source-bound receipt](F10-CLOSURE-RECEIPT.json) records the test titles and source hashes. The [historical retest crosswalk](FOCUSED-BROWSER-RETEST.json) matches 69 of the 87 previously failing cases by exact file and title to passing focused runs; 18 have no matching passing receipt in this crosswalk. This is not a replacement 87-case full acceptance run. Some fixtures and selectors changed after checking the current interface, including formatted monetary values and mobile navigation. The focused run uses isolated synthetic responses and does not establish all 33 Admin contexts or full authenticated visual acceptance.

The protected preview separates catalog quantity from optional in-game amount. Checkout and mobile/prepaid previews reject malformed or mismatched responses. Favorites clears protected content on expiry and returns keyboard focus to sign-in. Admin navigation waits for hydration before opening. Backend tests passed 612/612; Nuxt build and typecheck passed. The [package reconciliation](PROVIDER-PACKAGE-RECONCILIATION.json) remains read-only. No provider calls, Aiven writes, migration apply or live transactions were used for these checks.

The guarded Admin sweep passed 89 tests, with six additional CMS and notification checks. The [33-context crosswalk](F09-FOCUSED-COVERAGE.json) records scoped tests and hashes for each context. These runs cover selected reads, denials, recovery and synthetic writes; complete CRUD by role, state and audit behavior is still open. The [F-10 inventory](F10-ACTION-INVENTORY.md) remains partial because the actual business-action denominator has not been established.
