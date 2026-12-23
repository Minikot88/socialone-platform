# Frontend feature boundaries

Use feature-based modules. Separate `authentication`, `customer`, `admin`, `catalog`, `orders`, `wallet`, `payments`, and `support`. Group markets under `markets/`: `game-topup`, `social-services`, `game-accounts`, `gaming-gear`, `memberships`, `mobile-topup`, `prepaid-cards`, `listings`, and `affiliate`. Add shared feature modules for `pricing`, `cart`, `checkout`, `activities`, `favorites`, and `notifications` only when authorized. These are boundaries, not implemented features or pages.
