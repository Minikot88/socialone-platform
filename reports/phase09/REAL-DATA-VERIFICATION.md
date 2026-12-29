# Real catalog data verification

## Read-only Aiven evidence, 2026-12-29

The diagnostic verified the development `socialone_db` target with `verify-full` TLS configuration, then used a repeatable-read, read-only transaction. The HTTP fetch boundary was denied. No provider calls, data changes, migrations or publication actions were made.

| Source | Stored products/services | Stored variants | Evidence and limits |
| --- | ---: | ---: | --- |
| Rexzy | 73 | 869 | 330 verified input contracts, 508 partial, 31 verified without extra fields. Three normalized category groups suggested. |
| ADS4U | 4,494 | 0 separate variant rows | 4,488 staged, 6 unavailable. All 4,494 have observed rate, quantity bounds and operation flags in stored payload; 561 suggested category groups. Rate currency/unit requires approval. |
| BYShop | 42 | 42 | 16 suggested category groups. Purchase remains disabled; no enablement performed. |

All 4,609 names were present. Category suggestions are not assigned categories. All 905 existing mappings were pending, inactive, with unknown region and input match. The snapshot reports zero published products.

The second guarded read found 115 drafts (60 game, 42 membership, 6 mobile, 7 prepaid), 905 inactive/manual variants, 7 inactive markets, zero master categories, product-category links, product images, retail prices, active pricing rules or inventory items. There were 904 provider-cost rows and 330 catalog input schemas. The distribution-approval table was absent. These counts do not establish rights, stock or publication eligibility. No commercial rights, prices, stock or images were invented.

## Rexzy game staging shape

The bounded `rexzy-staging.mts` read checked all 73 Rexzy products and linked variants. The 60 game products have 508 stored package entries and variants; 502 have provider cost rows and pending mappings, and 6 have no mapping. All game input contracts are partial, with account required and per-product server requirements unverified. 43/60 have HTTPS image references, which do not establish usage rights. No game description, publisher, region or server fields were present in the inspected source payload. No linked canonical game detail, category or image records were found.

The provider payload has `system`, `company_id`, `name`, `image_url`, `currency`, `packages[{amount,provider_cost,description}]`. `currency` is provider catalog cost currency, not verified in-game currency. The source identity is company plus package amount; variants carry `input_contract`, and mappings link internal variants to provider variants. Preserve unknowns and freshness. Staging must keep mappings inactive until verified and must not invent rights, retail prices, stock or game currency.

`rexzy-staging.json` SHA-256 `8a3bf430ea5fc646e3596607eb7d7f585611178d1fee6725547290eb7179c65f`. `readiness-metadata.json` SHA-256 `3ed5bd9dcc8e2baf5cc5d94e9e29c6357250dc062a6c4738ecd04e6d86f0eb27`.

## Request counting

An isolated Nest/Fastify test exercised 35 GET injections against synthetic stored/missing data, search, filters, pagination, detail, cart, dashboard and provider preview, including denied and failure responses. The test blocked HTTP/socket/fetch egress and asserted zero attempts, including Rexzy, ADS4U and BYShop. The fixture was updated to include the owned cart market required by the current contract; the first run failed without it. This does not prove a populated authenticated browser or live worker execution. No provider endpoint was called.

## Evidence

Files are under `.local-tools/complete-real-data-qa/`.

- `catalog-snapshot.json` — SHA-256 `4de5f4dea5aa2fd3dbeb4c8fba98c87920b06eb77eb15d19a9f235ef721571a3`
- `readiness.json` — SHA-256 `9363d715fac2c7b420c2b2e134b77dfb09a50cdf822d9efa1b7b6c16ddc01a7b`
- `http-results.json` — SHA-256 `3904259d09afa8f3c1c1f987e3b08a6e44da44c6137b5f194090ea178b03b188`
- `egress-retest.log` — SHA-256 `5ddbc534009b6190966bc2fe6898e0d9c689076f9a67e1f37bf2942d54ad7d4d`

The read-only scripts and isolated test copy are in the same directory. The existing original egress test was copied without changing its assertions; only import resolution and the missing market fixture were adjusted.

## Protected preview follow-up, 2026-12-29

The protected preview now exposes stored game identity, publisher and region when present, bounded source mappings, observed provider cost and freshness, verified field definitions and allowlisted validation rules. Missing information remains unknown. Source cost is never presented as an approved retail price. Rexzy image references are classified for review without exposing or loading unapproved URLs.

A guarded, TLS-verified, read-only Aiven sample exercised the actual preview service for one product in each stored type (game, membership, mobile and prepaid). It returned 30 packages, 30 source mappings and costs, 29 source input contracts and 11 stored input schemas. It returned zero approved prices, known stock values, approved images or eligible products. This is a four-product service sample, not an authenticated browser test or a complete per-package comparison. The full source counts above remain the database inventory evidence. Sample receipt SHA-256 `92635be34bc7612d273358d0c1f27f4ba807029a9cefc81b4b4cf095c3a25f87`.

Backend typecheck/build and 600 tests across 114 files passed with ignored local diagnostic specs excluded. Frontend typecheck, 36 unit tests and isolated Nuxt build passed. Isolated game selection checks passed at 390 and 1440 pixels. Support create/reply safety checks passed 30 Chromium/WebKit cases with synthetic responses and zero unmocked writes. No Aiven writes, migrations, provider calls or publication were performed in this follow-up.
