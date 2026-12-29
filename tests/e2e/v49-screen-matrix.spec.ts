import { expect, test } from "@playwright/test";
import { v49Viewports } from "./v49-viewports";

test.describe.configure({ timeout: 3_600_000 });

const nil = "00000000-0000-0000-0000-000000000000";
const userScreens: Array<[number, string]> = [
  [1, "/"],
  [2, "/search?q=phase09"],
  [3, "/activities"],
  [4, "/activities/not-published"],
  [5, "/reviews"],
  [6, "/catalog/game-topup"],
  [7, `/games/${nil}`],
  [8, "/games/guide/not-published"],
  [9, `/games/${nil}/review`],
  [10, `/orders/status/${nil}`],
  [11, `/orders/status/${nil}`],
  [12, `/orders/status/${nil}`],
  [13, "/social"],
  [14, "/social"],
  [15, `/social/${nil}`],
  [16, `/social/${nil}`],
  [17, "/social/history"],
  [18, "/marketplace/accounts"],
  [19, `/marketplace/accounts/${nil}`],
  [20, `/marketplace/accounts/${nil}/contact`],
  [21, `/marketplace/accounts/${nil}/report`],
  [22, "/marketplace/gear"],
  [23, `/marketplace/gear/${nil}`],
  [24, "/marketplace/gear/compare"],
  [25, `/marketplace/gear/${nil}/offers`],
  [26, "/digital/memberships"],
  [27, `/digital/memberships/${nil}`],
  [28, "/digital/memberships/compare"],
  [29, "/auth/login"],
  [30, "/auth/register"],
  [31, "/auth/recovery"],
  [32, "/auth/reset"],
  [33, "/auth/verify"],
  [34, "/auth/mfa"],
  [35, "/auth/session-expired"],
  [36, "/account"],
  [37, "/account/profile"],
  [38, "/favorites"],
  [39, "/recently-viewed"],
  [40, "/notifications"],
  [41, "/loyalty"],
  [42, "/account/coupons"],
  [43, "/referral"],
  [44, "/check-in"],
  [45, "/wallet"],
  [46, "/wallet/deposit"],
  [47, "/payment"],
  [48, "/cart"],
  [49, "/checkout"],
  [50, "/orders"],
  [51, `/orders/${nil}`],
  [52, `/wallet/${nil}/history`],
  [53, "/refunds"],
  [54, "/news"],
  [55, "/news/not-published"],
  [56, "/skins"],
  [57, "/skins/not-published"],
  [58, "/events"],
  [59, "/events/not-published"],
  [60, "/events/calendar"],
  [61, "/help"],
  [62, "/faq"],
  [63, "/support"],
  [64, "/support/new"],
  [65, `/support/${nil}`],
  [66, "/about"],
  [67, "/contact"],
  [68, "/terms"],
  [69, "/privacy"],
  [70, "/legal/refunds"],
  [71, "/affiliate-disclosure"],
  [103, "/status/empty"],
  [104, "/status/error"],
  [105, "/status/offline"],
  [106, "/status/denied"],
  [107, "/utility/mobile"],
  [108, "/utility/prepaid"],
];
const adminScreens: Array<[number, string]> = [
  [72, "/admin/dashboard"],
  [73, "/admin/orders"],
  [74, `/admin/orders/${nil}`],
  [75, "/admin/users"],
  [76, "/admin/roles"],
  [77, "/admin/providers"],
  [78, "/admin/provider-sync"],
  [79, "/admin/games"],
  [80, "/admin/packages"],
  [81, "/admin/social"],
  [82, "/admin/service-approval"],
  [83, "/admin/classifieds"],
  [84, "/admin/gear"],
  [85, "/admin/memberships"],
  [86, "/admin/partners"],
  [87, "/admin/product-feed"],
  [88, "/admin/pricing"],
  [89, "/admin/financial-overview"],
  [90, "/admin/ledger"],
  [91, "/admin/refunds"],
  [92, "/admin/promotions"],
  [93, "/admin/loyalty"],
  [94, "/admin/cms-activities"],
  [95, "/admin/media"],
  [96, "/admin/seo"],
  [97, "/admin/notifications"],
  [98, "/admin/support"],
  [99, "/admin/reports"],
  [100, "/admin/audit"],
  [101, "/admin/health"],
  [102, "/admin/settings"],
  [109, "/admin/mobile"],
  [110, "/admin/prepaid"],
];

test("all 110 canonical V49 screen IDs resolve to an implemented surface", async ({
  request,
}) => {
  test.setTimeout(120_000);
  for (const [screenId, path] of [...userScreens, ...adminScreens]) {
    const response = await request.get(path);
    expect(response.status(), `screen #${screenId} ${path}`).toBeLessThan(500);
    expect(await response.text(), `screen #${screenId} ${path}`).not.toContain(
      "Page not found",
    );
  }
  expect(userScreens).toHaveLength(77);
  expect(adminScreens).toHaveLength(33);
});

async function setTheme(
  page: import("@playwright/test").Page,
  theme: "light" | "dark",
) {
  const html = page.locator("html");
  await expect.poll(async () => {
    await page.evaluate((value) => {
      localStorage.setItem("nuxt-color-mode", value);
      document.documentElement.classList.remove("light", "dark");
      document.documentElement.classList.add(value);
    }, theme);
    return ((await html.getAttribute("class")) ?? "").split(/\s+/).includes(theme);
  }, { timeout: 5_000 }).toBe(true);
}

async function navigate(page: import("@playwright/test").Page, path: string) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await page.goto(path, { waitUntil: "domcontentloaded", timeout: 60_000 });
    } catch (error) {
      lastError = error;
      if (attempt === 0) await page.waitForTimeout(250);
    }
  }
  throw lastError;
}

async function auditVisualScreens(
  { page: initialPage, context }: { page: import("@playwright/test").Page; context: import("@playwright/test").BrowserContext },
  screens: Array<[number, string]>,
) {
  const failures: string[] = [];
  const runtimeErrors: string[] = [];
  let activeScreen = "";
  let page = initialPage;

  const observe = (target: import("@playwright/test").Page) => {
    target.on("pageerror", (error) => runtimeErrors.push(`${activeScreen}: ${error.message}`));
    target.on("console", (message) => {
      if (message.type() !== "error") return;
      const text = message.text();
      if (/server responded with a status of 401|server responded with a status of 403|server responded with a status of 404/i.test(text)) return;
      runtimeErrors.push(`${activeScreen}: console ${text}`);
    });
    target.on("response", (response) => {
      const responsePath = new URL(response.url()).pathname;
      const expectedMissingFixture = response.status() === 404 && responsePath.includes(nil);
      if (response.status() >= 500 || response.status() === 429 || (response.status() === 404 && responsePath.startsWith('/v1/') && !expectedMissingFixture)) runtimeErrors.push(`${activeScreen}: HTTP ${response.status()} ${responsePath}`);
    });
    target.on("requestfailed", (request) => {
      if (new URL(request.url()).pathname.startsWith("/v1/")) runtimeErrors.push(`${activeScreen}: API request failed ${request.method()} ${new URL(request.url()).pathname}`);
    });
  };
  observe(page);

  for (const [screenId, path] of screens) {
    activeScreen = `#${screenId} ${path}`;
    if (page.isClosed()) {
      page = await context.newPage();
      observe(page);
    }
    let response;
    try {
      await page.setViewportSize({ width: 1440, height: 900 });
      response = await navigate(page, path);
    } catch (error) {
      failures.push(`${activeScreen}: browser navigation failed (${error instanceof Error ? error.message : "unknown error"})`);
      if (page.isClosed()) {
        page = await context.newPage();
        observe(page);
      }
      continue;
    }
    if (!response || response.status() >= 500) {
      failures.push(
        `${activeScreen}: navigation returned ${response?.status() ?? "no response"}`,
      );
      continue;
    }

    const main = page.locator("main");
    if (!(await main.count()))
      failures.push(`${activeScreen}: missing main landmark`);
    const headings = await page.locator("main h1").count();
    const expectedUnavailableDetail = /^\/(activities|games)\//.test(path) && Boolean(await main.locator('[role="alert"]').count());
    if (headings !== 1 && !expectedUnavailableDetail)
      failures.push(`${activeScreen}: expected one main h1, found ${headings}`);

    for (const theme of ["light", "dark"] as const) {
      try {
        await setTheme(page, theme);
      } catch {
        failures.push(`${activeScreen}: cannot activate ${theme} theme`);
        continue;
      }

      for (const [width, height] of v49Viewports) {
        await page.setViewportSize({ width, height });
        const layout = await page.evaluate(() => {
          const root = document.documentElement;
          const body = document.body;
          const actionable = [
            ...document.querySelectorAll<HTMLElement>(
              'a,button,input,select,textarea,[role="button"]',
            ),
          ].filter((element) => {
            const style = getComputedStyle(element);
            return (
              style.display !== "none" &&
              style.visibility !== "hidden" &&
              element.getClientRects().length > 0
            );
          });
          const unnamed = actionable.filter((element) => {
            const labelledBy =
              element
                .getAttribute("aria-labelledby")
                ?.split(/\s+/)
                .map((id) => document.getElementById(id)?.innerText ?? "")
                .join(" ") ?? "";
            const name =
              element.getAttribute("aria-label") ||
              labelledBy ||
              element.getAttribute("title") ||
              element.innerText ||
              (element instanceof HTMLInputElement ||
              element instanceof HTMLTextAreaElement ||
              element instanceof HTMLSelectElement
                ? element.labels?.[0]?.innerText
                : "") ||
              "";
            return !name.trim();
          }).length;
          const measured = actionable.map((element) => {
            const rect = element.getBoundingClientRect();
            const rail = element.closest<HTMLElement>('.main-nav, .mobile-store-nav, .featured-game-rail');
            if (!rail || !['auto', 'scroll'].includes(getComputedStyle(rail).overflowX) || rail.scrollWidth <= rail.clientWidth) {
              return { element, rect, clippedInScrollArea: false };
            }
            const left = rail.getBoundingClientRect().left + rail.clientLeft;
            const right = left + rail.clientWidth;
            if (rect.left >= left - 1 && rect.right <= right + 1) {
              return { element, rect, clippedInScrollArea: false };
            }

            const initialScroll = rail.scrollLeft;
            // A scrollable rail still has to expose each complete control in its viewport.
            const shift = rect.left < left ? rect.left - left : rect.right - right;
            rail.scrollTo({ left: initialScroll + shift, behavior: 'instant' });
            const revealed = element.getBoundingClientRect();
            rail.scrollTo({ left: initialScroll, behavior: 'instant' });
            return { element, rect: revealed, clippedInScrollArea: revealed.left < left - 1 || revealed.right > right + 1 };
          });
          const outOfBounds = measured.filter(({ rect }) => {
            return (
              rect.width > 0 &&
              (rect.left < -1 || rect.right > window.innerWidth + 1)
            );
          }).length;
          const clipped = measured.filter(({ element, rect, clippedInScrollArea }) => {
            if (clippedInScrollArea) return true;
            for (
              let ancestor = element.parentElement;
              ancestor;
              ancestor = ancestor.parentElement
            ) {
              const style = getComputedStyle(ancestor);
              if (!["hidden", "clip"].includes(style.overflowX)) continue;
              const bounds = ancestor.getBoundingClientRect();
              if (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)
                return true;
            }
            return false;
          }).length;
          return {
            scrollWidth: Math.max(root.scrollWidth, body.scrollWidth),
            unnamed,
            outOfBounds,
            clipped,
          };
        });
        if (layout.scrollWidth > width + 1)
          failures.push(
            `${activeScreen} ${theme} ${width}x${height}: horizontal overflow (${layout.scrollWidth}px)`,
          );
        if (layout.unnamed)
          failures.push(
            `${activeScreen} ${theme} ${width}x${height}: ${layout.unnamed} unnamed visible controls`,
          );
        if (layout.outOfBounds)
          failures.push(
            `${activeScreen} ${theme} ${width}x${height}: ${layout.outOfBounds} visible controls beyond horizontal viewport`,
          );
        if (layout.clipped)
          failures.push(
            `${activeScreen} ${theme} ${width}x${height}: ${layout.clipped} controls clipped by a containing region`,
          );
      }
    }
  }

  expect(
    runtimeErrors,
    `browser console, page errors, or failing API responses:\n${runtimeErrors.slice(0, 80).join("\n")}`,
  ).toEqual([]);
  expect(
    failures,
    `V49 browser matrix issues (${failures.length}):\n${failures.slice(0, 160).join("\n")}`,
  ).toEqual([]);
}

const allVisualScreens = [...userScreens, ...adminScreens];
for (let start = 0; start < allVisualScreens.length; start += 8) {
  const screens = allVisualScreens.slice(start, start + 8);
  const first = screens[0]?.[0] ?? start + 1;
  const last = screens.at(-1)?.[0] ?? first;
  test(`visual and semantic matrix screens ${first}–${last}`, async ({ page, context }) => {
    await auditVisualScreens({ page, context }, screens);
  });
  test(`theme persistence screens ${first}–${last}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const root = page.locator('html');
    const toggle = page.getByRole('button', { name: 'สลับธีม' });
    let savedTheme: 'light' | 'dark' | undefined;
    for (const [screenId, path] of screens) {
      await navigate(page, path);
      await expect(toggle, `screen #${screenId} theme switch`).toBeEnabled();
      if (savedTheme) await expect(root, `screen #${screenId} saved theme`).toHaveClass(new RegExp(`\\b${savedTheme}\\b`));
      savedTheme = (await toggle.getAttribute('aria-pressed')) === 'true' ? 'light' : 'dark';
      await toggle.click();
      await expect(root, `screen #${screenId} selected theme`).toHaveClass(new RegExp(`\\b${savedTheme}\\b`));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(toggle).toHaveAttribute('aria-pressed', String(savedTheme === 'dark'));
      await expect(root, `screen #${screenId} restored theme`).toHaveClass(new RegExp(`\\b${savedTheme}\\b`));
    }
  });
}
