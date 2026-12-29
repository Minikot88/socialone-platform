# Public catalog storefront contract

All paths below are SocialOne backend GET routes under `/v1`. These reads use stored data. Page load, search, filters and pagination must not invoke a provider sync or purchase.

## Private development preview

Open `/admin/development-preview` from Admin Catalog. The preview GETs require
`catalog.manage` and return `Cache-Control: private, no-store`. The preview
loads in the browser and keeps draft records out of the server-rendered shell.

* `GET /v1/catalog/admin/development-preview` accepts `page`, `q` and
  `productType`. It returns twelve draft or published cards per page with
  categories, market state, package counts and approved bundled images.
* `GET /v1/catalog/admin/development-preview/:id` accepts `page` for packages.
  The detail includes the saved description, region policy and server records
  when present, saved input-field metadata and current publication eligibility.
  It excludes raw validation payloads, account inputs and delivery codes.
* Retail price is null unless a current price matches the approved pricing
  policy, active rule and market currency. Stored stock refers to available,
  unexpired inventory in SocialOne. Null means the count is unknown.
* The Provider Products page browses the stored source snapshot, including
  unmapped services. Its Rexzy field names and requirement states come from the
  stored contract. Unknown region or per-product server requirements need review.

Preview makes no Provider API calls or data changes. It works on the existing
development schema while the two migrations await B-11. Public publication and
live purchase have separate gates.

## Catalog

- `/catalog/markets` returns an array of active markets with `id`, `code`, `name`, `locale`, `currency_code`, and `country_code`.
- `/catalog/products` accepts `page` (default 1), `pageSize` (default 25, maximum 100), `market` (market code), `category` and `brand` (UUIDs), `productType` (`game`, `social_service`, `gear`, `membership`, `mobile`, `prepaid`), `q` (trimmed, maximum 120 characters), and `sort` (`newest` or `name`). It returns `{ data, page, pageSize, total }`.
- `/catalog/products/:id` returns one published product by UUID. Unpublished products and products in inactive markets are not public. Social services additionally require approved compliance review.
- Product rows include `id`, `canonical_id`, `market_id`, `brand_id`, `product_type`, `slug`, `name`, `description`, category links, `fromCatalogProductImagesProductId`, and active `fromCatalogProductVariantsProductId`. Image entries have nullable `artwork_url`; only approved, clean, public bundled artwork with a matching digest is resolved. Never infer storage URLs. Variant prices use `fromCatalogPricesVariantId: [{ currency_code, retail_minor }]`, with minor units as strings. A missing price is not zero.
- `/catalog/variants/:id/availability` returns `{ available, stock_available }`. Unknown stock is null and fails closed for non-redirect fulfillment. Redirect fulfillment can be available without managed stock. List variants may include `stock_available` but detail does not guarantee it; use the availability endpoint when required. Availability is not a purchase authorization.

## Domain reads

- `/games`, `/games/featured`, `/games/categories`, `/games/:id`, `/games/:id/availability` provide game reads. Featured is the curated stored subset, not a popularity ranking.
- `/social/platforms`, `/social/categories`, `/social/services`, `/social/services/:id`, `/social/services/:id/availability` provide social reads. Service filters include `platform` UUID and `kind`, alongside paging, `q`, and `sort`.
- `/digital/memberships`, `/digital/memberships/brands`, `/digital/memberships/categories`, `/digital/memberships/:id` and corresponding `/digital/mobile/products` and `/digital/prepaid/cards` reads provide digital data. Digital list filters include `category`, `brand`, `country` (two uppercase letters), `q`, `sort`, `page`, and `pageSize`.
- `/content/activities/markets/:marketId` returns a paginated public activity list. A market UUID is required. Use the returned `total` for counts.
- `/marketplace/listings/homepage` returns `{ data }` with up to ten newest published listings. Each card includes `id`, `title` and nullable `details` containing the game name, asking-price minor units and currency as stored strings when present. Browse and detail pages still use the full listings routes.

Use explicit loading, empty, and error states. A successful empty result means no matching published records, not a provider outage. Provider data stored for review is not public inventory.

## Admin catalog review

`GET /v1/catalog/admin/products?readiness=true&page=1&pageSize=25` requires
`catalog.manage`. It returns the usual page plus a `readiness` field per row.
Drafts have `{ product_id, eligible, blockers }` as on the detail endpoint.
Other statuses have null. The optional query accepts only `true` or `false`.
When enabled, the maximum page size is 25. Omitting it retains the original
response and 100-row limit. The category UUID filter applies to both modes.
Reviewing a page makes no changes and grants no publication or purchase rights.

## Admin product artwork

`POST /v1/catalog/products/:id/images` requires `catalog.manage` and an existing
`asset_id`. The API links only clean, public, rights-approved WebP that resolves
to a bundled storefront image with the matching digest. The link, product version
and audit event are written together. It returns 400 if the image cannot be served
and 409 for a duplicate, an existing primary image, or a concurrent attachment.
Image changes are draft-only. Withdraw a published product before changing its
images. Removing a link through `DELETE /v1/catalog/products/:id/images/:linkId`
also updates the product version and audit atomically. A missing link returns 404.

`GET /v1/catalog/admin/products/:id` includes `artwork_options` containing
`asset_id`, `artwork_url` and nullable `alt_text` for eligible local assets.
The current primary is the entry with `is_primary` in `fromCatalogProductImagesProductId`.
If no option is available, the Admin page keeps selection disabled.

`PATCH /v1/catalog/admin/products/:id/primary-image` requires `catalog.manage`
and a closed body with `asset_id` and `row_version`. It checks the current
draft version and image eligibility again. Selecting a new primary keeps the
previous image as a secondary link. A successful response contains `product_id`,
`asset_id` and the incremented `row_version`. Reload on 409 or an uncertain
response. Neither route uploads files or retrieves images from providers.

## Reviewing stored categories

With `catalog.manage`, open `/admin/provider-products`. The private
`GET /v1/admin/providers/:code/catalog-preview` endpoint accepts an optional
`category` on ADS4U and BYShop. Pass the exact stored category, including
spacing, URL encoded, up to 240 characters. It intersects with the name or ID
search `q` before counting and paging. Rexzy uses `system` instead. The
normalized `category_suggestion` is review metadata. Selecting it neither
assigns a public category nor grants distribution or pricing approval.

With `master.data.manage`, load the current row from
`GET /v1/master-data/admin/categories`. Both
`PATCH /v1/master-data/admin/categories/:id` and the legacy
`PATCH /v1/master-data/categories/:id` require `name`, `sort_order`, `active`
and an `original` snapshot of those three fields plus `category_type_id`,
`parent_id`, `code` and `slug`. Preserve original whitespace. Clients sending a
flat replacement must switch to this body. Missing snapshots return 400.
After 409 reload and review before resubmitting.

## Stock and fulfillment

Only unexpired available units count. Prepaid and code memberships require
unallocated, unredeemed delivery codes. Other stock-backed variants exclude
code-linked units. Ordinary redirects can proceed without physical inventory.
Unknown membership delivery methods remain unavailable. Product-level
availability does not identify a specific plan. Verify the selected variant
before preview. Mobile fulfillment remains gated separately.

At publication, every active variant that will be shown needs an effective
market-currency price matching its applicable rule. Each provider-backed
variant needs a verified usable source. This includes social services and
automatic fulfillment without a local delivery code, even if no mapping
has been saved. At least one variant must be available.
An otherwise eligible out-of-stock option may remain visible. Deactivate
incomplete variants before submitting the product for publication.

## Market visibility

With `catalog.manage`, open `/admin/catalog-markets`. The private, uncached
`GET /v1/catalog/admin/markets` includes closed markets and a count of products
whose stored status is published. Public `GET /v1/catalog/markets` lists active
markets only. Send `active` and the exact `updated_at` read from the private
listing as `expected_updated_at` to `PATCH /v1/catalog/markets/:id`. All
market edits now require this timestamp. Read the list again after saving.

Closing hides the market. Withdraw its published listings before reopening.
Reopening requires active language, currency and any assigned country.
Existing products prevent reassignment of the market code, country, language
or currency. A conflict returns 409. Opening a market never changes a price,
approves a mapping or publishes a draft.

## First price on a draft

Both methods at `/v1/catalog/admin/variants/:id/initial-price` require
`catalog.manage` and `catalog.pricing.manage`. Responses are private and
uncached. Admin loads a proposal only when the operator requests it.

* GET returns `enabled: false` while owner policy approval is disabled.
  Otherwise the server resolves the active rule for a draft variant without
  any price rows. A markup requires a compatible verified mapping, an eligible
  stored cost and exact currency precision. No provider request is made.
* After explicit confirmation, POST the complete `proposal` object from GET.
  It binds product, variant, product version, rule ID and type, currency,
  precision and integer minor units. The server locks the product and variant,
  recalculates, compares and writes the first price, history, version and audit
  together. The effective time comes from the server. Publication is separate.
* A policy-disabled POST returns 503. A stale proposal, prior price or competing
  write returns 409. After an uncertain result, reload the product and check
  price history before acting. This endpoint cannot replace a prior price.
