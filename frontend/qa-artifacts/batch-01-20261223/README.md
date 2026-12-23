# Batch 01 Visual and Functional Evidence

Date: 2026-12-23  
Source revision before changes: `0e8ecb7` (`main`)  
Local app: `http://127.0.0.1:3000/v4/th/`  
Reference: checked-in approved V49 bundle at `zip/socialone-handoff-v49/mockup-v49/dist/index.html`  
Capture: Playwright with installed Google Chrome 159, 1440 × 900, light theme, Thai locale.

This is a focused Batch 01 review, not a full 110-screen visual acceptance. The remote reference site was unavailable to this session, so screenshots use the approved local V49 bundle. Pixel mismatch fractions below are measurements of screenshot differences only; they do not mean visual acceptance, and no pass threshold was defined.

## Canonical screen review

For every ID, `before/local-{id}.png` is the application before this change. `after/reference-{id}.png`, `after/local-{id}.png`, and `after/diff-{id}.png` are the reference, current application, and pixel-difference output from the final desktop capture.

| ID | Implemented behavior / observed change | After mismatch fraction | Status |
| --- | --- | ---: | --- |
| 15 | Service-detail route now renders the full service, platform, URL, quantity, and summary flow. Local sample request uses validation and does not call a provider. | 0.0888 | Functional targeted test passes; visual differences remain. |
| 20 | Classified contact opens a dedicated contact form with channel and message validation; local sample submission only. | 0.3203 | Functional targeted test passes; visual differences remain. |
| 21 | Classified report opens a dedicated report form with reason/details/evidence URL validation; local sample submission only. | 0.3203 | Functional targeted test passes; visual differences remain. |
| 25 | Product detail can navigate to the dedicated Store Offers state, showing its offer and empty/unavailable destination state. | 0.3671 | Functional targeted test passes; visual differences remain. |
| 29 | Login screen captured with local QA session fixture. | 0.6073 | Existing and targeted auth tests pass; visual differences remain. |
| 30 | Registration screen captured with local QA session fixture. | 0.5543 | Existing auth coverage passes; visual differences remain. |
| 31 | Recovery screen captured with local QA session fixture. | 0.4760 | Existing recovery coverage passes; visual differences remain. |
| 32 | Reset-password route now retains a long reset-token fragment in the canonical target; application consumes/removes the fragment while showing the reset form. | 0.4760 | Existing recovery coverage passes; visual differences remain. |
| 35 | Expired-session query now reaches the expired-session state in the shared storefront shell. | 0.6930 | Targeted expired-session test passes; visual differences remain. |
| 55 | Article detail captured with local QA fixtures enabled. | 0.1955 | Screen render verified; no new article-workflow test in this batch. |

The mismatch values show that several screens still differ materially from V49. No visual-parity pass is claimed.

## Functional checks

- Full Vitest suite: **156 test files, 1,166 tests passed**.
- Focused Batch 01 suite: **6 test files, 79 tests passed**.
- ESLint on changed Vue/TypeScript files: passed.
- Nuxt TypeScript check: passed.
- Nuxt production build: passed. Existing large-chunk, CSS source-map, and `@vueuse/core` export deprecation warnings remain.
- HTTP smoke tests against loopback app: HTTP 200 for `/v4/th/`, `/v4/th/services?service=demo-content`, `/v4/th/game-accounts?action=contact`, and `/v4/th/offers/gear?offer=101&view=stores`.
- Playwright Chromium launch: passed. Firefox and WebKit launch checks are blocked because their Playwright browser executables are not installed in this environment.

## Acceptance limits

- Only these 10 IDs were visually compared, at one desktop viewport, one theme, and Chromium.
- The 17-viewport × 2-theme × 3-engine matrix (11,220 cases), all remaining 100 canonical screens, accessibility/browser console checks, and complete visual/action inventories remain unverified.
- Full functional acceptance and owner visual acceptance remain open. The pixel-difference output is evidence for review, not acceptance by itself.
- Local QA fixture mode is for development review only; its sample submission paths do not call backend, payment, or provider services.

