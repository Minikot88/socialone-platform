# Operations

Use pnpm workspaces and bind native local services to `127.0.0.1`. Aiven `socialone_db` is the approved development DB with verified TLS. Prisma Migrate is the schema authority. Do not reset, seed or run destructive tests. Migration `20261224120000_support_review_reports` is applied and Prisma reports the database up to date. The database has 17 application schemas and 131 business tables; `public.newtable` remains present and unchanged. Fourteen THB logical ledger accounts exist (7 test and 7 live); no wallet, opening balance or ledger transaction was created. The provisioning scripts require explicit local execution flags.

After restoring the ignored Windows `backend/.env.migrate` and original Aiven CA, use the approved development connection in `DIRECT_URL` with `schema=system`, `sslmode=verify-full` and `sslrootcert`. From `backend`, run `pnpm.cmd exec prisma migrate status` for migration history and `pnpm.cmd exec prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code` for the read-only schema comparison. Check the reported Phase 09 revision `20261226120000_phase09_engagement_seo_legal` against the live history. The datasource-to-schema comparison uses no shadow database.

Transfer the ignored environment files between Macs and Windows using the owner's secure copy or secrets manager. On Windows, update only the CA path in `DIRECT_URL` to the URL-encoded absolute path of the restored `backend/.secrets/aiven-ca.pem`. The backend CA path is resolved from the backend working directory. Before committing, run `git ls-files -- .env backend/.env backend/.env.migrate backend/.secrets/aiven-ca.pem` and confirm it returns no paths. For confirmed credential exposure, revoke or rotate the database passwords and provider keys at the issuer. Preserve the original encryption keys in secure storage for a controlled rotation and any necessary re-encryption. Removing files from the index leaves the original Git history reachable.

Provider credentials belong in ignored `backend/.env`. On Windows, use a user-restricted NTFS ACL for credentials and private checkpoint files. Keep values out of chat, database settings, logs and Git. Rexzy, ADS4U and BYShop have read-only clients. Database credential references contain environment-variable names only. Rexzy requests default to 30/minute with configurable limits and bounded retry. ADS4U catalog is staged for internal inspection. `LIVE_PURCHASE_ENABLED` and `BYSHOP_LIVE_PURCHASE_ENABLED` stay false. History and order status reads default off.

Rexzy is the only provider routed through the approved local static-egress tunnel. Set `REXZY_PROXY_ENABLED=true` and `REXZY_PROXY_URL=socks5h://127.0.0.1:1080` in ignored `backend/.env`; the backend accepts only this loopback SOCKS5 remote-DNS endpoint for Rexzy. Its HTTPS transport is Rexzy-origin allowlisted, rejects redirects, verifies TLS, and fails closed if the proxy is missing or unavailable. ADS4U and all other services continue to use direct connections.

On Windows, the existing owner-managed `SocialOne-Rexzy-Tunnel` Scheduled Task is the primary tunnel lifecycle. It uses the authorized SSH identity, the configured Linode host pin with strict matching and the automatic SSH agent. The task runs after logon and on a one-minute trigger with IgnoreNew. The owner verified the configured pin against the host public key in Linode Cloud Manager LISH on 2026-12-28 UTC. Retain the existing task, identity and loopback listener. Use these read-only checks when the owner reports a recovery.

```powershell
Set-Location 'D:\git\socialone-platform'
Get-ScheduledTask -TaskName 'SocialOne-Rexzy-Tunnel'
Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 1080
.\scripts\rexzy-tunnel.ps1 -Action Verify
```

Verification uses TLS through the loopback SOCKS listener and compares its egress to the approved Linode address. Start or recover the existing task using the approved Windows owner workflow.

The separate macOS workflow uses **Mac Terminal** with `scripts/rexzy-tunnel.sh start`, `status`, `verify`, `reconnect` and `stop`. `start` is idempotent, binds only to `127.0.0.1:1080`, uses the existing SSH key/control socket, requests macOS Keychain/SSH-agent integration and requires the pre-verified host key. If the key requires a passphrase, SSH prompts in the local terminal; do not put it in `.env`, a script or chat. Run `ssh-add --apple-use-keychain "$HOME/.ssh/socialone_linode"` once from Mac Terminal when the key has not been stored, then rerun `scripts/rexzy-tunnel.sh start`. `status` and `verify` check the control socket, loopback listener, public IP echo and the IP Rexzy's Cloudflare trace reports. `start`/`reconnect` refuse a port conflict; `stop` exits only the matching SSH master. No command is run on Linode LISH for routine tunnel management.

The current Windows snapshot completed 80 approved TLS GETs through SOCKS. It contains 74 products and 876 choices across game, mobile and prepaid systems. Aiven read-only comparison found 863 equal recorded costs, one new product and seven new choices. Live stock quantities were absent from the provider response. The existing staging remains at 73 products, 869 choices and 863 inactive pending mappings. Staging refresh, live purchase and live scheduled provider reads remain gated. The current Aiven backup and effective PITR window need authenticated management evidence.

Encryption keys for MFA, dynamic sensitive inputs, digital delivery and marketplace contact are stored separately in ignored `backend/.env` (mode `0600`); the pre-existing MFA key was preserved. Newly generated keys were backed up to the existing macOS login Keychain and read back for verification without printing key material. Cross-device restore was not tested. Keep keys distinct and versioned and do not print them from setup or diagnostic commands.

The Windows backend uses Brevo SMTP on port 465 with `SMTP_SECURE=true`. Verified implicit TLS and SMTP AUTH passed. The single owner maintenance email was accepted by the relay. Inbox delivery and application workflows have separate evidence. Keep the owner-approved login, SMTP key and verified sender in ignored `backend/.env`. Media uploads retain the existing storage and scanning requirements.

Use the project-local Windows Redis launcher for the configured development endpoint.

```powershell
.\scripts\redis-local.ps1 -Action Start
.\scripts\redis-local.ps1 -Action Status
.\scripts\redis-local.ps1 -Action Stop
```

The launcher verifies the cached Redis 8.12.2 archive before extraction, owns only the loopback listener on `127.0.0.1:6379`, and retains its AOF under the ignored `.local-tools/redis-runtime/data` directory. The worker and its manual health check use the same local Redis endpoint. The live provider schedule remains disabled pending tunnel and runtime verification. [Worker configuration](../../backend/src/workers/README.md)

The Windows Aiven-connected NestJS smoke passed 19 public GET route checks, 14 unauthenticated protected-route checks, database health and OpenAPI (345 operations over 305 paths). The application and pool were closed after verification.
