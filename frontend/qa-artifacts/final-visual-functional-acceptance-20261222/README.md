# Final Visual and Functional Acceptance Evidence

- Build: Nuxt 4.7.1 production QA build, compiled with `VITE_LOCAL_FRONTEND=1` and tested through loopback only.
- Layout matrix: 11,220/11,220, 110 canonical IDs × 17 viewport sizes × 2 themes × Chromium, Firefox and WebKit; zero missing routes, layout failures or console errors.
- Functional workflows: 60 browser scenario executions passed across the three engines. See the four workflow JSON files.
- Visual comparison: 110/110 screens captured against the checked-in V49 handoff HTML at 1440×900/light. `screen-differences.csv` and `.json` record actual per-ID pixel differences. This is a review artifact, not a visual pass: the measured mean mismatch was 0.3257 and median 0.27655, and some route variants do not reproduce the same canonical modal/state.
- Performance: `performance-lab.json` records local LCP, FCP, CLS, TTFB, event timing and transfer sizes at mobile, tablet and desktop widths. These are lab samples, not field Core Web Vitals.
- Approved art used: V49 `m03-hero.webp`, `socialone-signature-background.webp`, and bundled licensed Inter/Noto Sans Thai/Caveat fonts. No third-party game cover was copied from a reference screenshot; production rights for real game/publisher marks remain unverified.
- Functional acceptance remains partial: local QA workflows only. Four of 188 literal V49 action candidates now have direct mapped PASS evidence; 184 candidates remain unverified. Backend integration is not part of this acceptance.
- `home-desktop-after.png` and `home-mobile-after.png` are final Chromium screenshots. The approved reference is `SOCIALONE_APPROVED_VISUAL_REFERENCE/03-homepage-header-and-hero.png`; per-screen V49 HTML differences are recorded in the CSV/JSON above.

Per-screen generated pixel-difference images remain in the ignored `.local-tools` directory. The tracked CSV/JSON files preserve per-screen measurements without adding 110 binary diff captures to the repository.
