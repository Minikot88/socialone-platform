# Real game content contract (Local V4)

Existing `/api/v1/market/staff/assets` retains session/CSRF/catalog permission.
Asset metadata adds `owner_name`, `rights_url`, `usage_scope` (unverified,
commercial, editorial), `rights_checked_at`, `rights_expires_at`, and `provenance`
(unverified, official, owner). An image URL alone never grants permission.
Normal approval requires complete current evidence; editorial permission is
restricted to article images. Existing two-account Admin publication review
remains the only normal publication path. Fixtures stay rehearsal-only.

`GET /api/v1/market/staff/game-content/sources` requires support permission.
`POST .../sources/{game_id}` updates a known official source's mode, schedule,
access note and enabled flag. RSS/Atom is opt-in, requires documented access
permission, exact registered HTTPS host, bounded fetch and no redirects. Manual
sources do not scrape. `POST .../sources/{game_id}/sync` queues a read-only job.
`GET .../queue` returns metadata awaiting editorial review, never a published
article. Automated imports neither copy full articles nor approve content.

`POST .../details/{slug}` requires support permission and an existing draft
article. It records game, character, skin, collection, rarity, official price
and currency, date-only schedule, region and verification date. Missing facts
remain null. Editing a published entry requires a draft and another review.
A game may cite an exact publisher article listed in its `manual_detail_urls`.
This list applies only when validating draft details. Source settings and feed
workers continue to use the registered `allowed_hosts`, and assets retain
their separate rights review.
`GET /api/v1/market/game-content/{slug}` exposes details only for publicly
approved articles. Availability is computed at request time; an end boundary
is exclusive. Date-only intervals do not invent a sale time.

Celery Beat refreshes pending game image metadata hourly and checks due sources
each minute. Source intervals, health, attempt/success timestamps and bounded
sync receipts persist in PostgreSQL. A changed source item re-enters the review
queue; it never rewrites an approved article or emits a notification.
