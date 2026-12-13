# SocialOne Search

## Local contract

Vue SSR emits the public page, canonical, search metadata, Open Graph, and eligible JSON-LD in the first HTML response. The reviewed source catalog drives product facts, inventory, media, redirects, and language eligibility. The XML files are an inspection surface. Local robots blocks all paths, and the runtime emits no search submissions or analytics calls. Business and policy previews have canonical URLs and stay outside the sitemap and alternate sets while operator and policy information awaits approval.

| Endpoint | Contract |
| --- | --- |
| `GET /sitemap.xml` | Index of nonempty language sitemaps. |
| `GET /sitemaps/{locale}.xml` | Canonical public pages in a published locale. Later batches use `{locale}.2.xml` and so on. Preview-only locales and fixture databases have no sitemap. |
| `GET /api/v1/market/search-inventory` | Anonymous map of published locale codes to relative canonical sitemap URLs. Fixture mode returns an empty map. |
| `GET /api/v1/market/render-snapshot` | Public snapshot keyed by `locale` and decoded relative `path`. Its alternate set requires a published locale and, for a non-Thai detail or guide, a published translation. |
| `GET /api/v1/market/staff/seo` | Support staff only. Translation state, missing source items, published URL inventory, redirects and per-URL policies. |
| `POST /api/v1/market/staff/seo/policy` | Support staff and CSRF. Takes the decoded canonical `path`, `include_in_sitemap`, and `emit_schema`. Both flags must be booleans. Changes are audited. |
| `POST /api/v1/market/staff/redirects` | Support staff and CSRF. Takes `source_path`, `target_path` and 301 or 308 `status`. New redirects require a published canonical destination and reject chains. |
| `POST /api/v1/market/staff/redirects/remove` | Support staff and CSRF. Removes the exact `source_path` and logs the operator. |

To verify a local candidate, run `python scripts/verify-search-local.py --base http://localhost:8000 --report reports/private/search-local.md` against the rebuilt Compose endpoint, or supply the port of the local SSR candidate. The script reads loopback URLs only.

## Production configuration handoff

The following fields belong to an approved production deployment. Use `search-production.example.json` as the deployment record template. All switches start disabled and the Local runtime keeps its loopback policy.

| Deployment input | Configuration |
| --- | --- |
| Public origin | Confirm one business-owned HTTPS origin. Use that origin consistently for canonical URLs, sitemaps, hreflang, Open Graph, structured data and redirect verification. Production ingress must preserve the canonical hostname and require a separate deployment profile. |
| Google Search Console | Add the owned domain property, provision the issued DNS TXT record and verify ownership. Submit `/sitemap.xml` after checking public crawl rules on the approved origin. Use URL Inspection on representative published and intentionally excluded URLs. |
| Bing Webmaster Tools | Verify ownership via the method issued for that domain, then submit `/sitemap.xml`. Keep the verification and submission results in the deployment record. |
| IndexNow | Generate a deployment-specific key and serve the UTF-8 key file at the root of the approved origin. Configure the approved publisher to send same-origin canonical URLs for actual publish, update or removal events. Deduplicate and batch, and record status and retry disposition. Leave the publisher disabled until property verification. |
| Analytics | Create an owned GA4 web stream, record the `G-…` measurement ID, and connect it to a production-only consent-aware tag. Remove raw query strings, UID, credentials, payment data and user identifiers from analytics payloads. Verify opt-in, opt-out and SPA navigation using the production consent setup. |
| Commerce policy | Activate Offer markup only once the page represents a real purchasable offer in that market, with the verified THB price and current availability visible on the page. Local checkout uses Test Wallet. |
| Publishing | Require reviewed page copy and appropriate market eligibility before releasing locale URLs. For news and events retain the original source and date. Use only approved/licensed cover images. |

Sources for deployment setup: [Search Console ownership](https://support.google.com/webmasters/answer/9008080), [Bing verification](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b), [IndexNow configuration](https://www.indexnow.org/documentation), [GA4 measurement ID](https://support.google.com/analytics/answer/9539598), [Google hreflang guidance](https://developers.google.com/search/docs/specialty/international/localized-versions).
