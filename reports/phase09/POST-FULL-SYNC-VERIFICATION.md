# Post Full Sync verification

Starting HEAD `8b354fa7354811af4603e3f9a626cbcd46f0533d` was on `main`. Git confirmed `8b354fa`, `a19fb90` and `74bd051` are all ancestors. Frontend changes were checked against the current file contents before integration.

## Aiven catalog reconciliation

The read-only PostgreSQL reconciliation covered every stored provider product, variant and canonical draft. Current means the record is linked to the latest successful, complete provider snapshot. Availability describes the stored observation. The reconciliation used verified TLS and completed in 17.5 seconds without provider requests.

| Provider | Stored products or services | Current | Historical | Observations |
| --- | ---: | ---: | ---: | --- |
| Rexzy | 74 | 74 | 0 | 869 current packages with 863 unknown and 6 unavailable. Ten historical-only variants are unavailable. All expected current costs and currencies matched. Input contracts are 323 verified, 508 partial and 38 with no additional fields. There are 57 source image references awaiting rights approval. |
| ADS4U | 4,496 | 4,478 | 18 unavailable | 560 categories in the current snapshot and 562 stored source labels including history. All 4,478 current services have a source rate and quantity bounds. Billing unit and currency require confirmation. |
| BYShop | 42 | 42 | 0 | 16 stored categories and 42 variants. At the last snapshot, 22 variants were available and 20 unavailable. All 42 have unknown input requirements. The provider API remained disabled. |

All 115 canonical products remain drafts with 905 inactive variants and 905 pending/inactive mappings. The existing evaluator reported zero publication-eligible products. The canonical inventory has no active markets, active category links, approved artwork, active retail prices or inventory. Per-game currency, region and server metadata are absent from the canonical game records. The available mobile input contract is preserved. Commercial rights, price policy and missing per-product evidence require an authorized decision or verified source before activation.

Admin can now browse stored ADS4U and BYShop source categories on demand, including historical labels, with stored and unavailable counts. ADS4U displays the source rate and leaves currency and unit unconfirmed. These controls use the protected internal API and preserve existing draft and mapping workflows.

## Catalog sync controls

The Admin panel can read history, check the last complete run and inspect scheduling. The development-only write surface accepts a per-provider catalog request or an interval and enable state when explicitly enabled. Compatible reads are grouped into one provider snapshot. Rexzy and ADS4U expose the catalog operation. Other operation types and BYShop are rejected. Manual and recurring work use the existing scheduled-jobs table with audited changes, revision checks and one active lease per provider. The runner uses the existing snapshot importers, including Rexzy checkpoint resume and payload-based change detection. It requires a separate explicit execution approval and a pinned verified development database host.

The isolated PostgreSQL/Fastify fixture verified access denial, default-off behavior, interval changes, stale revisions, exclusive claim, child-write fencing, and transactional audit. Opened controls were exercised in Chromium with intercepted API writes. Request attempts and changed-record counts report the latest completed importer result. Failed-record counts can be unknown when the importer stops before producing a summary. There is no per-record progress feed or all-run request counter. Live scheduler startup, live manual dispatch, per-data-type operations beyond the combined catalog and application caching remain outside current acceptance.

Independent review accepted the default-off local candidate `894b1310c7d68f8e7ccf60c6c71a72502c1cb10b04906255eb00e2ee1ed9d44b` in attempt `a8a73db2-79a1-48e2-8f4f-a74e3198f1ca`. The earlier reviews required child-write fencing, exact database host verification and rejection of unsafe connection URL options. The current acceptance has no live execution authority.

Follow-up attempt `9a53bd39-2851-4de1-bc40-4193f597c130` accepted candidate `40c72244c69cdde7cccde70a77abedc9392003fdaab7afb49d3cf00efb2b438f`. Sync history now loads when opened. A permission denial in history, schedule controls or source categories clears the protected preview and cancels its pending reads.

## Functional, runtime and performance

- Social validates quote quantity, currency, basis and amount before showing a price. Edits or a variant change invalidate an in-flight receipt. Chromium, Firefox and WebKit passed 36 isolated checks, including the action inventory witness. Two historical Social cases passed in Chromium after aligning the fixtures with the current UI. The third remains open. The inventory counts visible and enabled controls for the specific fixture. Those controls do not establish distinct functional actions across the full application.
- Admin role permission mutations with uncertain results require a fresh read before retry. A denied response clears protected controls. The historical scoped-role case passed in Chromium, Firefox and WebKit with the current navigation and a fresh read before repeating a write. The role fixture covered 17 viewport pairs in both themes per browser.
- Firefox reproduced an AppContainer registry failure in the Codex sandbox. The local Windows host run passed with the browser sandbox intact. It used an isolated SSR server and blocked unmocked API traffic.
- Mobile account and More-menu navigation now close the disclosure and focus the main content. The six targeted checks passed across Chromium, Firefox and WebKit. The four historical header cases remain open.
- Chromium visited ten current local routes without overflow or browser provider requests. Fresh dark-OS sessions used V49 Light, and non-home canvas checks returned `#F2F5FA`. The two-game isolated test preserved separate package labels, units, region and form fields across a switch. Populated public market verification still depends on eligible products.
- Redis responded with zero hits and misses before and after the route probe. The catalog read path uses PostgreSQL directly. Nine guarded SSR routes made 33 internal GETs and zero external attempts. The guarded backend egress suite and worker fixtures passed. No new live provider work ran.
- Direct Aiven preview measurements used a dedicated read-only connection, two or three measured calls per scope and an excluded warm-up. Median/nearest-rank p95 in milliseconds were 934/1,061 for all catalog drafts, 1,043/1,880 for Rexzy game, 2,293/2,945 for mobile, 747/937 for cash cards, 931/1,240 for ADS4U and 928/1,198 for BYShop. The small sample measures direct service time before HTTP and browser rendering. Preview performance remains open.
- A follow-up with Prisma query events measured seven SQL statements per provider preview on a single read-only connection. Two warmed Rexzy mobile responses measured 646–841 ms and each serialized about 278 kB of product and variant data. Other provider scopes measured 595–606 ms and 16–68 kB. These observations use separate samples and do not establish a before/after improvement.

Evidence remains under `.local-tools/post-full-sync/` and `.local-tools/full-sync-verification/`. No Aiven migration or write, public activation, purchase, payment, paid API call, push or deployment was performed. Recovery and B-11 migration apply remain on hold.
