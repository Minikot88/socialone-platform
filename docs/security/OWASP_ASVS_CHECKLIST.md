# SocialOne V4 security acceptance

Scope is the loopback candidate running PostgreSQL and Test Wallet. The
[OWASP ASVS 5.0](https://owasp.org/projects/asvs) Level 2 review is partial.
These checks are a project control inventory and evidence map.

| Control area | Checked in V4 | Outstanding |
|---|---|---|
| Authentication and sessions | Existing adopted hashes verified, Argon2id for new or upgraded passwords, rotated opaque session token, hashed token in database, HttpOnly and SameSite cookies, logout and password change revocation tests | Complete recovery design, distributed login throttling, session policy review and HTTPS Secure cookie coverage |
| Authorization and ownership | Server-side RBAC and its revocation, CSRF and Host/Origin checks, customer restrictions, distinct application DB identity | Complete endpoint-by-role inventory and negative integration tests for each object |
| Input and output | Pydantic login contract, bounded JSON body, CSP, parameterized domain SQL, safe Vue text binding and Content-Type checks | Migrate compatibility routes to typed contracts, review output schemas, validate controls across all pages |
| Provider boundary | Fixed HTTPS destinations, redirect denial, secret redaction, request allowlist, fixture-based no-dispatch checks | Confirm actual permissions and request/response shapes during separately authorized read-only test |
| Finance | PostgreSQL transactions, append-only application grants, exact satang, repeat-order guard, concurrent insufficient-credit and ledger checks | Full financial branch coverage, pending/approved demo top-up flow, durable multi-worker reconciliation coverage |
| Operations and secrets | Loopback-only NGINX mapping, Redis and PostgreSQL behind internal network, runtime role, DPAPI-protected local database credentials, Gitleaks staged source scan, SQL dump/restore | Full independent control review, credential rotation drill, all environment security baselines, verified release evidence |

The exception for Secure cookies applies to the current loopback HTTP runtime.
Evidence and scanner dispositions are tracked in
[the V4 execution report](../../V4_EXECUTION_REPORT.md).
