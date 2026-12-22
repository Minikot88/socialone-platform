# V49 responsive acceptance — main application

Layout checks ran against the local application build at http://127.0.0.1:5174/v4/. Results below cover 29 route variants, 17 viewport sizes and both themes. They do not establish complete visual parity for the 110 canonical screens.

| Browser | Theme | Layout checks passed | Failed |
|---|---|---:|---:|
| Chromium | Light | 493/493 | 0 |
| Chromium | Dark | 493/493 | 0 |
| Firefox | Light | 493/493 | 0 |
| Firefox | Dark | 493/493 | 0 |
| WebKit | Light | 493/493 | 0 |
| WebKit | Dark | 493/493 | 0 |

Total 2,958 checks. The requested 110 × 17 × 2 × 3 canonical matrix remains incomplete. The tested route variants include search and selected admin routes, and cannot be counted as 29 fully accepted canonical screens.

Checks inspect the active theme, main heading, document overflow and completed broken images. No browser console errors were recorded. These checks do not establish visual parity, modal behavior, animation quality or accessibility across the entire application. The separate workflow suite covers one keyboard/axe scan and a theme/reduced-motion check per engine.

Evidence and sample screenshots

- [Chromium](qa-artifacts/real-application-20261222/summary-chromium.json)
- [Firefox](qa-artifacts/real-application-20261222/summary-firefox.json)
- [WebKit](qa-artifacts/real-application-20261222/summary-webkit.json)
- [Home light](qa-artifacts/real-application-20261222/chromium-light-1440-home.png)
- [Home dark](qa-artifacts/real-application-20261222/chromium-dark-1440-home.png)
- [Mobile home](qa-artifacts/real-application-20261222/chromium-light-390-home.png)
- [Mobile admin](qa-artifacts/real-application-20261222/chromium-dark-390-admin-mobile-topup.png)
