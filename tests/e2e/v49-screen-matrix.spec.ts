import { expect, test } from '@playwright/test';

const nil = '00000000-0000-0000-0000-000000000000';
const userScreens: Array<[number, string]> = [
  [1, '/'], [2, '/search?q=phase09'], [3, '/activities'], [4, '/activities/not-published'], [5, '/reviews'],
  [6, '/catalog/game-topup'], [7, `/games/${nil}`], [8, '/games/guide/not-published'], [9, `/games/${nil}/review`],
  [10, `/orders/status/${nil}`], [11, `/orders/status/${nil}`], [12, `/orders/status/${nil}`], [13, '/social'], [14, '/social'],
  [15, `/social/${nil}`], [16, `/social/${nil}`], [17, '/social/history'], [18, '/marketplace/accounts'], [19, `/marketplace/accounts/${nil}`],
  [20, `/marketplace/accounts/${nil}/contact`], [21, `/marketplace/accounts/${nil}`], [22, '/marketplace/gear'], [23, `/marketplace/gear/${nil}`],
  [24, '/marketplace/gear/compare'], [25, `/marketplace/gear/${nil}/offers`], [26, '/digital/memberships'], [27, `/digital/memberships/${nil}`],
  [28, '/digital/memberships/compare'], [29, '/auth/login'], [30, '/auth/register'], [31, '/auth/recovery'], [32, '/auth/reset'],
  [33, '/auth/verify'], [34, '/auth/mfa'], [35, '/auth/session-expired'], [36, '/account'], [37, '/account/profile'], [38, '/favorites'],
  [39, '/recently-viewed'], [40, '/notifications'], [41, '/loyalty'], [42, '/coupons'], [43, '/referral'], [44, '/check-in'],
  [45, '/wallet'], [46, '/wallet/deposit'], [47, '/payment'], [48, '/cart'], [49, '/checkout'], [50, '/orders'], [51, `/orders/${nil}`],
  [52, `/wallet/${nil}/history`], [53, '/refunds'], [54, '/news'], [55, '/news/not-published'], [56, '/skins'], [57, '/skins/not-published'],
  [58, '/events'], [59, '/events/not-published'], [60, '/events/calendar'], [61, '/help'], [62, '/faq'], [63, '/support'],
  [64, '/support/new'], [65, `/support/${nil}`], [66, '/about'], [67, '/contact'], [68, '/terms'], [69, '/privacy'],
  [70, '/legal/refunds'], [71, '/affiliate-disclosure'], [103, '/status/empty'], [104, '/status/error'], [105, '/status/offline'],
  [106, '/status/denied'], [107, '/utility/mobile'], [108, '/utility/prepaid'],
];
const adminScreens: Array<[number, string]> = [
  [72, '/admin/dashboard'], [73, '/admin/orders'], [74, `/admin/orders/${nil}`], [75, '/admin/users'], [76, '/admin/roles'],
  [77, '/admin/providers'], [78, '/admin/provider-sync'], [79, '/admin/games'], [80, '/admin/packages'], [81, '/admin/social'],
  [82, '/admin/service-approval'], [83, '/admin/classifieds'], [84, '/admin/gear'], [85, '/admin/memberships'], [86, '/admin/partners'],
  [87, '/admin/product-feed'], [88, '/admin/pricing'], [89, '/admin/financial-overview'], [90, '/admin/ledger'], [91, '/admin/refunds'],
  [92, '/admin/promotions'], [93, '/admin/loyalty'], [94, '/admin/cms-activities'], [95, '/admin/media'], [96, '/admin/seo'],
  [97, '/admin/notifications'], [98, '/admin/support'], [99, '/admin/reports'], [100, '/admin/audit'], [101, '/admin/health'],
  [102, '/admin/settings'], [109, '/admin/mobile'], [110, '/admin/prepaid'],
];

test('all 110 canonical V49 screen IDs resolve to an implemented surface', async ({ request }) => {
  test.setTimeout(120_000);
  for (const [screenId, path] of [...userScreens, ...adminScreens]) {
    const response = await request.get(path);
    expect(response.status(), `screen #${screenId} ${path}`).toBeLessThan(500);
    expect(await response.text(), `screen #${screenId} ${path}`).not.toContain('Page not found');
  }
  expect(userScreens).toHaveLength(77);
  expect(adminScreens).toHaveLength(33);
});
