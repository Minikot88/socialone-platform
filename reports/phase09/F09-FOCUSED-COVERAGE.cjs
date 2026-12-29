// Map the guarded Admin sweep to applicable contexts. A match is scoped evidence only.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = fs.readFileSync('.local-tools/post-full-sync/admin-context-sweep-r2.log');
const text = bytes.toString(bytes[0] === 255 && bytes[1] === 254 ? 'utf16le' : 'utf8');
if (!/89 passed \(/.test(text) || /^\s*\d+ failed \(/m.test(text)) throw Error('Expected passing Admin sweep');
const extra = fs.readFileSync('.local-tools/post-full-sync/admin-cms-notifications-r2.log');
const extraText = extra.toString(extra[0] === 255 && extra[1] === 254 ? 'utf16le' : 'utf8');
if (!/6 passed \(/.test(extraText) || /^\s*\d+ failed \(/m.test(extraText)) throw Error('Expected passing CMS/notification run');
const tests = [...(text + '\n' + extraText).matchAll(/^\s*ok\s+\d+\s+tests[\\/]+e2e[\\/]+([^:]+):\d+:\d+\s+›\s+(.+?)\s+\([\d.]+(?:ms|s)\)/gm)]
  .map(([, file, title]) => ({ file, title: title.split(' › ').at(-1) }));
const contexts = [
  [72,'dashboard','admin-overview',/^admin dashboard/], [73,'orders','admin-overview',/^Admin orders/],
  [74,'order detail','admin-overview',/^admin order detail/], [75,'customers','admin-users'],
  [76,'roles','admin-roles'], [77,'provider API','admin-providers'], [78,'sync history','admin-providers',/history/],
  [79,'games','admin-games'], [80,'game packages','admin-packages'], [81,'social catalog','admin-social-draft'],
  [82,'service approval','admin-service-approval'], [83,'classifieds','admin-classifieds'], [84,'gear','admin-gear'],
  [85,'memberships','admin-overview',/digital admin #85/], [86,'partners','admin-partners'],
  [87,'product feed','admin-overview',/product feed/], [88,'pricing','admin-pricing-status'],
  [89,'finance overview','admin-financial-overview'], [90,'ledger','admin-ledger',/ledger/i],
  [91,'refunds','admin-ledger',/refund/i], [92,'promotions','admin-promotions-recovery'],
  [93,'loyalty','admin-loyalty'], [94,'CMS activities','qa-cms-drafts'], [95,'media','admin-overview',/media inventory/],
  [96,'SEO','admin-seo-locales'], [97,'notifications','admin-notifications-read'], [98,'support','admin-support-reply-race'],
  [99,'reports','admin-overview',/admin report search/], [100,'audit','admin-overview',/audit action/],
  [101,'health','admin-overview',/system health/], [102,'settings','admin-settings-editor'],
  [109,'mobile catalog','admin-overview',/digital admin #109/], [110,'prepaid catalog','admin-overview',/digital admin #110/],
];
const rows = contexts.map(([id, name, stem, pattern]) => {
  const matches = tests.filter(t => t.file === `phase09-${stem}.spec.ts` && (!pattern || pattern.test(t.title)));
  return { id, name, status: matches.length ? 'FOCUSED_ONLY' : 'NO_MATCH_IN_SWEEP', tests: matches.map(t => ({
    ...t, sourceSha256: sha(fs.readFileSync('tests/e2e/' + t.file)),
  })) };
});
fs.writeFileSync('reports/phase09/F09-FOCUSED-COVERAGE.json', JSON.stringify({
  scope: 'Synthetic Chromium Admin sweep. Tests cover specific operations and states, not full CRUD or all roles.',
  logs: [sha(bytes), sha(extra)], passedTests: tests.length, contexts: rows,
}, null, 2) + '\n');
console.log(`Recorded ${rows.length} contexts, ${rows.filter(r => r.tests.length).length} with focused evidence`);
