# Backend modules

Phase 05 modules include `auth`, `users`, `access-control`, `admin`, `audit`, `master-data`, and `system`. Login uses Argon2id and opaque session tokens stored only as SHA-256 hashes. Email delivery is restricted to verification and recovery flows. Google/Facebook login is deferred. Passkeys require a focused schema migration before implementation. SMTP and actual Aiven mutation acceptance remain external/runtime checks.

The remaining business module boundaries are reserved below; their business logic remains out of scope until separately approved.

`auth`, `users`, `access-control`, `catalog`, `pricing`, `game-topup`, `social-services`, `game-accounts`, `gaming-gear`, `memberships`, `mobile-topup`, `prepaid-cards`, `activities`, `favorites`, `cart`, `checkout`, `orders`, `payments`, `wallet`, `ledger`, `refunds`, `receipts`, `providers`, `notifications`, `support`, `admin`, `reports`, `audit`, `reconciliation`.
