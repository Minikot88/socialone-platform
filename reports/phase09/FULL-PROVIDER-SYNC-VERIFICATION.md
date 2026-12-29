# Full provider catalog sync — 2026-12-29

The authorized development database was read and updated using the existing provider import commands. Both purchase flags remained false. No schema migration, publication, retail-price creation, purchase, payment, or deployment was performed.

| Provider | Latest fetched | Stored products | Result |
| --- | ---: | ---: | --- |
| Rexzy | 74 products, 869 choices across three systems | 74 | 869 current variants; 863 exact THB cost records, 6 unavailable choices. Ten historical variants remain unavailable. Stock for the 863 priced choices is unknown. |
| ADS4U | 4,478 services, 560 categories | 4,496 | 18 missing historical services retained as unavailable. Currency, billing unit and required inputs remain unverified. Internal use only. |
| BYShop | Not fetched | 42 | Existing snapshot retained; API disabled. No activation or purchase. |

The database contains 4,612 provider product rows, including historical records. The current Rexzy and ADS4U snapshots contain 4,552 products/services. These counts are not canonical published products. The provider APIs did not supply an independently verifiable global total or pagination contract for these responses; completeness beyond the returned lists is not certified.

Read-only verification found no duplicate provider IDs or Rexzy package amounts, missing current variants, or mismatched current Rexzy costs/currencies. Rexzy supplied 57 accepted HTTPS image references, not approved assets. No images were downloaded or published. No publisher, region or server values were present in the checked stored fields. The existing order contract establishes mobile phone input and no additional cash-card inputs; game server requirements remain unverified.

Source payloads retain allowlisted catalog metadata, source identifiers and endpoint identifiers. Sync items record payload digests and outcomes; runs record completion and timestamps. Unknown fields and credentials are not retained. Raw responses are not a byte-for-byte archive. ADS4U services are not converted into retail variants without verified billing and rights.

The importer preserves historical records, refuses materially smaller snapshots, checkpoints Rexzy details, and distinguishes listed prices from live stock. Local and transaction locks protect supported concurrent execution; cross-host upstream deduplication is not guaranteed. A protected Admin sync history is available. Manual imports remain explicitly authorized local commands; the Admin sync action and scheduled catalog jobs are not enabled.

Suggested intervals for future Admin configuration are catalog/categories 24h, packages/services 12h, costs 6h, necessary availability 30–60m, balances 60m, and images/inputs on source change. These are proposals only. Combine overlapping reads and leave all catalog schedules disabled until approved.

Local evidence is retained under `.local-tools/full-sync-*` and `.local-tools/full-sync-verification/`. Backend tests passed 602/602, importer tests 14/14, and backend/frontend type checks and isolated builds passed. Protected browser verification with a real authorized Admin session remains outstanding.
