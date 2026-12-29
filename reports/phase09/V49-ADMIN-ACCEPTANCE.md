# F-09 Admin acceptance

The [current focused crosswalk](F09-FOCUSED-COVERAGE.json) links passing isolated tests to each of the 33 contexts. It records selected operations and states, including CMS and notification access recovery. It does not establish complete CRUD or permission coverage. F-09 remains PARTIAL.

F-09 remains PARTIAL. The table retains all 33 canonical Admin contexts. The current scoped evidence includes #88 pricing-rule confirmation and #102 Settings editing alongside the earlier read and action coverage.

Retained checks carry forward from their named receipts. The allowed-role writes recorded here cover the isolated #74 cancellation and #94 draft archive lifecycles. Denied-role fixtures verify their corresponding authorization boundaries.

The Phase 09 continuation reproduced four historical failures in the Admin overview suite. The repaired suite passed 34 isolated Chromium and WebKit cases. The new evidence includes Dashboard keyboard recovery and Catalog, Orders, and Providers drill-downs, protected row removal on Orders and Product Feed access denial, and the 26-definition Settings read. The allowed and denied responses were isolated role fixtures. This evidence does not close the remaining CRUD or role checks for any context. Receipt `.local-tools/phase09-functional-current/admin-actions/candidate-final.log`, SHA-256 `df6409e626d267982b327533a1db67d2e8a6f00c089ce8730008d33229481243`.

| ID | Canonical context | Retained scope | Next required acceptance proof |
| --- | --- | --- | --- |
| 72 | Dashboard | BV/DX metrics read and populated layout | Authorized and denied scopes, failure/retry plus all applicable dashboard drill-down destinations |
| 73 | Orders | BO/CK/DX list, customer ID, exact total and denied roles. EE verifies status, search, pagination and retry with fixture rows | Remaining supported role-specific actions and broader order state coverage |
| 74 | Order detail | BO/CK/DX read and recovery | R4 adds five fixture action keys below. Independent protected review accepted R4 for this scope; follow the current Master for composed checks |
| 75 | Customers | DM member status and permission slice | Complete owner/operator versus read-only create/edit/status surfaces according to actual capabilities |
| 76 | Roles | DM role/permission slice | Full role permission and assignment lifecycle, version conflicts, denied grants and audit |
| 77 | Provider API | BV and EQ scoped registry reads, populated rendering, 401/403 and provider isolation on `5383e2c` | Complete authorized configuration actions and current versus recorded health behavior |
| 78 | Sync history | EQ verified direct entry, Rexzy-to-BYShop selection and redacted failures on three Windows engines. Manual sync rejects without provider or database access in the guard fixture | Complete item/outcome pagination, remaining roles and authorized staging behavior |
| 79 | Games | BT versioned draft maintenance and EQ Game mapping status scope, conditional update and atomic audit in isolated Nest fixtures | Verify remaining fields, roles, mapping activation prerequisites and PostgreSQL contention |
| 80 | Game packages | DA populated list | Full scoped draft create/edit/archive, validation, disable-on-connector state and audit where available |
| 81 | Social catalog | DA draft metadata and permissions | Complete authorized editing, recovery, search/filter and audit across actual states |
| 82 | Service approval | DA populated list | Apply scoped decisions using fixture-only state, enforce role, invalid transition, and audit |
| 83 | Classifieds | DG/DD/DK list and moderation slices | Complete pending/rejected/approved/reported role, error and audit combinations against current code |
| 84 | Gear | DC summary and draft editor route | Remaining draft lifecycle with category, affiliate selection, invalid data and audit |
| 85 | Memberships | BY populated typed catalog checks | Actual product/variant actions, access denial and lifecycle safeguards |
| 86 | Partners | CO/CV reads | Complete standalone partner edits and validation, recovery, permission and audit where supported |
| 87 | Product feed | CO/CV reads and populated feed | Run authorized feed configuration/read affordances through mock source and blocked import/publication |
| 88 | Pricing | CO/CQ/FD guarded preview, existing-rule status confirmation, audit and reconciled retry | Creation and other rule edits through the actual Admin UI, additional role/state combinations and approved live pricing inputs |
| 89 | Finance overview | 27/27 on Windows at `2901bc9`. Real Nest guards over isolated Finance grants allowed six keyboard drill-downs and populated GETs. Guest got 401 and out-of-scope grants got 403. Retained precision, 503 retry and all 102 populated layout checks passed | Verify remaining Finance roles and business actions in their individual contexts |
| 90 | Ledger | DS detail fields and populated layout | Full allowed read navigation and filter/export behavior, denied mutation boundary |
| 91 | Refunds | BR/BU/DW read, retry, search, denial and populated layouts | Fixture-only lifecycle for any permitted actions, permission, confirmation, retry and audit |
| 92 | Promotions | AZ role-scoped coupon workflow | Canonical promotion/activity create→edit→delete, version validation, retry and authorization |
| 93 | Loyalty | T scoped draft/manual paths | Full rules/tier edits and audit with qualification or issuance effects kept fixture-only |
| 94 | CMS activities | CF plus guarded archive of unpublished drafts, atomic audit, stale snapshot rejection, recovery after lost acknowledgment and keyboard focus | Complete remaining metadata, attachment and publishing actions with role and audit fixtures |
| 95 | Media | CO/CT plus combined search, scan and rights filters, page-one reset, exact retry and 403 data hiding | Complete asset detail, export and applicable authorized library writes |
| 96 | SEO | CS SEO draft locale/editor | Run full supported locale and metadata constraints, malformed redirects, recovery, role and audit cases |
| 97 | Notifications | CE populated/recovery cases | Complete configured template fields and permissions with non-delivery fixture routes |
| 98 | Support | X/BL/DN owner/staff paths | Finish assignment/status/reply, customer/operator scoping, validation and audit where supported |
| 99 | Reports | BV populated reports | Complete date/window filters, export controls, role boundaries and export audit |
| 100 | Audit | CH populated/filter/retry | Confirm complete authorized queries, detail/redaction and denial, ensure history remains read-only |
| 101 | Health | CT populated/failure/recovery | Complete exact permitted status actions and role visibility without service side effects |
| 102 | Settings | CO/CT populated reads; scoped typed editor, stale-version recovery, guarded write capability and internal-setting exclusions | Additional supported field/state combinations and exact published reference layout |
| 109 | Mobile catalog | BY typed catalog | Complete applicable configuration and catalog draft actions, rejected transition and audit |
| 110 | Prepaid catalog | BY typed catalog | Complete applicable configuration and catalog draft actions, rejected transition and audit |

## Current test references by context

All spec names in this list are under tests/e2e unless an isolated fixture or Master receipt is identified. References to fixture source are distinct from executed results.

- **#72, #73, #77, #87, #95, #99, #100, #101, #102** use phase09-admin-overview.spec.ts for bounded read, visibility, responsive or recovery actions. **#73** also verifies unauthenticated 401 and Support-only 403. Its authorized read fixture in phase09-admin-order-filter.spec.ts checks pagination, the combined status and search filters, and failed-read recovery.
- **#74** uses prior phase09-admin-overview.spec.ts order detail read, keyboard table navigation and recovery. New isolated R4 cases use admin-order.playwright.cjs and backend-fixture.spec.ts in the local F-09 evidence folder under .local-tools/phase09-acceptance-closure. Dedicated backend confirmation uses guest 401, Support 403, operator 200 and reader 200 with cancellation disabled. The readback-denied and PATCH-denied browser cases each verify their own negative outcome.
- **#75** uses phase09-admin-users.spec.ts and **#76** uses phase09-admin-roles.spec.ts for the scoped member and role permission fixtures.
- **#78** uses phase09-admin-providers.spec.ts. Direct provider history, mapping and selection retry passed on Chromium, Firefox and WebKit against `2afde25` with local GET fixtures.
- **#79** uses Master BT for scoped versioned draft fixture evidence. **#80** uses phase09-admin-packages.spec.ts plus DA, **#81** uses phase09-admin-social-draft.spec.ts plus DA and **#82** uses phase09-admin-service-approval.spec.ts plus DA.
- **#83** uses phase09-admin-classifieds.spec.ts and phase09-admin-listing-moderation.spec.ts. The separately accepted listing-report decisions in phase09-admin-listing-reports.spec.ts do not prove every classified editing state.
- **#84** uses phase09-admin-gear.spec.ts, **#85/#109/#110** the typed catalog rows in phase09-admin-overview.spec.ts, **#86** phase09-admin-partners.spec.ts, and **#88** phase09-admin-pricing.spec.ts plus phase09-admin-pricing-preview.spec.ts.
- **#89** uses phase09-admin-financial-overview.spec.ts. **#90/#91** use phase09-admin-ledger.spec.ts for retained Ledger and Refund read cases. The finance denial case does not complete refund mutations.
- **#92** uses phase09-coupons.spec.ts and Master AZ. **#93** uses phase09-admin-loyalty.spec.ts. For **#94** see CF and EI in the Master and content-admin-archive.spec.ts for the new backend archive regression. **#97** depends on Master CE for the earlier isolated notification checks. The R4 evidence below applies to #74.
- **#96** uses phase09-admin-seo-locales.spec.ts and phase09-admin-seo-layout.spec.ts. **#98** uses phase09-support-keyboard.spec.ts and phase09-support.spec.ts for bounded user/staff cases.

## #74 candidate action binding

Canonical V49 identifies the Admin detail screen and requires order number, customer, status and admin notes. The existing action inventory provides patterns. The keys below identify the exact actual-app fixture actions for this screen.

| Action key | Screen | Role | Preconditions | Expected observation |
| --- | --- | --- | --- | --- |
| order-cancel-open | 74 | Admin with commerce.orders.read and commerce.orders.manage | Exact awaiting-payment fixture and valid cookie | Editor opens by keyboard and focuses reason. Read-only and processing cases omit the action |
| order-cancel-discard | 74 | Same | Editor open with a draft reason | Discard clears the unsaved draft, returns focus and issues no PATCH |
| order-cancel-confirm | 74 | Same | Valid reason and CSRF | Exactly one PATCH. Validation or denied cases have no successful mutation. Audit and transition are atomic |
| order-cancel-readback | 74 | Same | Lost acknowledgement or stale status | GET-only proof before retry, error retains reason, ineligible/cancelled result removes submit, a denied read hides protected fields and any retry requires fresh proof and explicit confirmation |
| order-admin-note-read | 74 | Admin with commerce.orders.read | Successfully cancelled fixture | Shows the redacted administrator cancellation note from guarded audit. The customer status history shows a general cancellation reason |

New-action count for this lane is five distinct actual-app action keys in #74. Browser cases include overlapping outcomes. Coverage deltas for the other 32 contexts are zero until new tested evidence is bound. The existing API supports the cancellation reason in its authoritative audit event. Generic note editing and deletion require a distinct approved contract.

## R4 execution

- Exact isolated Nuxt client and SSR build passed.
- Exact backend fixture and impacted regressions 29/29 across six files. The command uses Vitest with --no-fsModuleCache because Vite otherwise reuses compiled overlay modules when the canonical path itself is unchanged.
- Exact R4 browser cases 21/21, seven each on Windows Chromium, Firefox and WebKit. The raw 39 PASS log also discovered 18 archived R3 test cases against the R4 fixture server. Those runs are excluded from R4 case counts.
- The alias-free checks use mock transaction fixtures plus real Nest request guards and the actual built Nuxt route. No real order, payment, Aiven test record, or provider was called.
