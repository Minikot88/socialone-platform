# Provider Integration

## Provider routing policy

The central routing policy for this phase is Game Top-up, Mobile Top-up, Cash Cards and slip-readiness through Rexzy, and Social Media Services through ADS4U. Legacy 24Term and 24Social remain historical references and must not be selected as automatic fallbacks. Live purchase operations remain disabled. Provider credentials and status never enable a purchase path by themselves.

The existing `integration` schema is the provider registry and source for provider accounts, API versions, capabilities, credentials references, products/variants, mappings, provider prices/history, routing, balance snapshots, sync runs/items, health, orders/events and reconciliation. Provider-specific tables are not permitted. Stable IDs, exact external IDs, existing mappings and price snapshots must be preserved. Mapping requires explicit admin verification; a name match alone is insufficient.

## Rexzy published API contract

The owner-referenced [Rexzy API documentation](https://rexzy.app/manage/api/docs) publishes `https://rexzy.app/api/v1`, Bearer authorization or `X-API-Key`, and read scopes for products, balance and order history. The docs app also publishes [Game Top-up](https://rexzy.app/manage/api/docs/game-topup), [Mobile Top-up](https://rexzy.app/manage/api/docs/mobile-topup), [Cash Card](https://rexzy.app/manage/api/docs/cash-card), [Slip](https://rexzy.app/manage/api/docs/slip) and [API key management](https://rexzy.app/manage/api/keys). The current read client exposes `GET /{game-topup|mobile-topup|cash-card}/balance`, `/products`, `/products/{company_id}`, `/orders`, and `/orders/{order_id}`. Slip balance/history are documented but are not exposed by the client. `company_id`, order IDs and phone/account values must remain strings. Provider examples are documentation fixtures only, not current account data.

Game/mobile/cash-card product examples expose company ID, name, image URL and `choices` with amount, description and price. They do not document a stable choice/package ID, game-server catalog, current availability field or a per-item currency for all systems. Until Rexzy confirms stable package IDs and those contracts, do not synthesize IDs, publish availability, or establish provider mappings. Static docs show slip verification endpoints as chargeable-scope operations and an example fee; current fee and merchant/recipient/payment validation are NOT_VERIFIED. Do not call them. Public docs do not verify PromptPay QR creation, payment-status webhook, settlement or fee contracts; PromptPay remains NOT_VERIFIED.

## ADS4U published API contract and use restriction

The [ADS4U API docs](https://ads4u.co/api) document `POST https://ads4u.co/api/v2` with form fields `key` and `action=services`; examples contain `service`, `name`, `type`, `category`, `rate`, `min`, `max`, `refill` and `cancel`. The docs do not establish a universal rate unit/currency, capability contract for every service, or reliable pagination. Preserve raw rate as a decimal string and do not price a service until rate unit/currency are verified. Do not infer current product counts from public marketing pages or sample responses.

The provider's [Terms](https://ads4u.co/terms) restrict collecting service lists, descriptions or prices for commercial benefit and prohibit automated collection. Because the Terms page does not clarify the separately documented reseller API's commercial reuse rights, the client requires an explicit local `ADS4U_COMMERCIAL_API_USE_APPROVED=true` gate. No ADS4U service-list API request, catalog import or commercial use is allowed until the owner confirms the applicable provider agreement/permission. Services must be reviewed for platform policy and legal compliance before publication; no service is auto-published.

## Credential and transaction controls

`.env.example` contains placeholders only. Store keys in the ignored, permission-restricted local `backend/.env`; never put keys in Aiven configuration, database rows, logs, traces, API responses, Frontend bundles or Git. Rexzy and ADS4U keys must be separate. Do not change provider IP allowlists. If a static egress address is required, obtain and verify that requirement with the provider before configuring it.

`LIVE_PURCHASE_ENABLED=false` is enforced in the current environment schema. The provider clients expose only allowlisted reads; they contain no order/refill/cancel/subscription operation. No provider retry is performed. This phase must not create provider orders, refund, purchase cash cards, verify a charged slip or initiate PromptPay. Unknown provider state must remain unresolved and be reconciled; it must not trigger fallback or repeated purchases.

Read-only provider balances, status and product/catalog responses are not Wallet transactions. Catalog sync into Aiven needs a reviewed target diff (new/changed/missing counts and sampled IDs) and owner approval before any write. The current Aiven registry has no Rexzy, ADS4U, 24Term or 24Social rows; do not alter provider records before credentials, verified contracts and explicit approval. Current provider API keys are not configured, so Live Read and current catalog counts are NOT_RUN.

## Supporting integrations

- Brevo SMTP: blocked until SMTP host/user/password and verified sender are configured. Preserve STARTTLS/TLS verification and send only authentication/verification/recovery/OTP email.
- Cloudflare R2: blocked until account, bucket, endpoint and narrowly scoped credentials are supplied. Upload stays disabled until signed URL limits, MIME/size checks, scanning and private/public access policy are implemented and tested.
- Redis/BullMQ: `backend/.env` has a local loopback Redis URL. A read-only PING returned `not_running`; do not start Docker. Provider-sync, status-sync, order-processing, outbox and reconciliation workers remain disabled until a real authorized Redis runtime is available.

References: [24Term Provider Specification](../../references/providers/24TERM_PROVIDER_SPECIFICATION.md) is retained as legacy history; it is not active routing evidence.
