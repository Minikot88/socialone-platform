# V49 action acceptance — main application

Evidence: [browser workflow results](qa-artifacts/real-application-20261222/workflows.json). Each scenario ran on Chromium, Firefox and WebKit using the local frontend adapter.

| Action ID | Screen ID | Browser scenario | Result |
|---|---|---|---|
| A109-CREATE-PUBLISH | 109, 107 | Create and publish a mobile item, verify storefront and refresh | PASS 3/3 |
| A107-CART-CHECKOUT | 107, 48, 50 | Validate mobile input, add, refresh, create simulated order and reload | PASS 3/3 |
| A7-QUOTE-ORDER | 7, 9, 50 | Quote game package, confirm simulated order, verify history and refresh | PASS 3/3 |
| A108-KEYBOARD-AXE | 108 | Keyboard focus and axe scan for serious/critical findings | PASS 3/3 |
| A36-PROFILE-SAVE | 36, 37, 38, 40 | Save profile, toggle wishlist, mark notification read and reload | PASS 3/3 |
| A1-THEME-MOTION | 1 | Toggle theme, refresh and verify reduced-motion styles | PASS 3/3 |

These are scenario IDs assigned for the tests, not a complete inventory of V49 action IDs. The remaining buttons, forms, dialogs and workflows have not been individually accepted. Total canonical action count and full pass/fail counts remain unverified. The local adapter does not execute real transactions.
