# 06 — QA handoff and known open issues

## Status on cancellation (21 December 2569)
**Full regression Version 49: INCOMPLETE / STOPPED by owner.** No further product code changes, tests or deployments after the stop request. Exact published commit is b935b810d0b84697acc1374c58a6103874d5f6eb.

The prior responsive-layout-only checkpoint had 3,740/3,740 cases (110 × 17 × 2). It was not proof of all actions, workflows or animation. The new full regression was interrupted. Last numerical checkpoint observed:
- Action cases 147 / 4,216, 141 passed, 2,150 controls exercised.
- Layout checks and route motion checks 147; workflow 0/0 at this checkpoint.
- 12 issues then visible. Additional failures appeared while running; final count not determined.
- Observed issues: “เพิ่มหลาย UID — แบบฟอร์ม Modal ยังไม่ปิด”; uncaught ReferenceError “o is not defined” on #7 and #47; fatal “o is not defined”. Seen in small viewport (320 both themes) and tablet viewport (820). Do not assume this is the complete list. Root cause analysis / fix / retest NOT_RUN.
- The published QA HTML version label is 41 and JS release/cache key 44; old local results can contaminate the interpretation. A local QA-metadata-only patch is stored in qa/unpublished-regression-report-version-fix.patch, NOT applied in the published source in this package. It does not fix product defects.
- Earlier QA rounds reported 3,604/3,604 layout and 318/318 actions on older 106-screen releases. Do not inherit those results as V49 regression evidence.

## Regression cases to preserve
- Search all games from header/home, no admin results in user search, correct no-results feedback; offline retry; checkout/empty state contrast. WebKit select text clipping at 390 and 1280; contrast of review preview size; new tab must retain selected theme.
- UX-012 (#64 → #65): preserve file name/status and content when available. Admin #98: show attachment filename, open/download and role behavior. Team Logs clear button accessible name: investigate, unconfirmed defect.
- Activity admin CRUD: real local image upload, file type/size/error states, schedule, priority/order, draft/paused/published/expired, all markets + matching game; user home and game detail consistency.
- Top-up: gateway-independent mock wallet/QR only; input UID and multi-UID, pack separation, cart, no automatic refund for OpenID top-ups, receipt and back to history.
- Social service: total for quantity × rate × link count, validate URL, enough credit, atomic deduction in mock state, history/status and admin visibility; insufficient wallet prevents submit.
- Membership, mobile, prepaid: each available brand/service and package, search, stock, invalid recipient, order, receipt, status, admin CRUD.
- Validate user/admin distinct shell, auth gating UX (not real security), internal/external navigation, modals, accessible names, keyboard paths, reduced-motion, page and card scrolling without horizontal page overflow.

## Suggested acceptance
17 viewports: 320×720, 360×800, 390×844, 430×932, 640×900, 641×900, 768×1024, 820×1024, 844×390, 960×720, 961×720, 1024×768, 1180×820, 1181×820, 1440×900, 1920×1080, 2560×1440. Two themes, Chrome/Firefox/WebKit where available. 110 canonical pages = 3,740 layout cases; full current harness additionally includes 12 inline-admin contexts and 2 shell/menu contexts, i.e. 124×34=4,216 action cases before browser multiplication. Use screen/role/state-based test coverage; viewport cases are a minimum representative matrix, not literally every possible pixel width. Capture screenshots and failed DOM/console evidence. Real-device animation smoothness requires device verification; no guarantee from sampled frames. Backend integration, real payment and provider status remain out of scope.
