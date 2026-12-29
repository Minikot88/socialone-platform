// Summarize the local guarded run without copying browser traces or credentials.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = file => sha(fs.readFileSync(file));
const log = '.local-tools/post-full-sync/closure-all-r16.log';
const bytes = fs.readFileSync(log);
const text = bytes.toString(bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf16le' : 'utf8');
const tests = [...text.matchAll(/^\s*ok\s+\d+\s+tests[\\/]+e2e[\\/]+([^:]+):\d+:\d+\s+›\s+(.+?)\s+\([\d.]+(?:ms|s)\)/gm)]
  .map(([, file, title]) => ({ file: `tests/e2e/${file}`, title, sourceSha256: digest(`tests/e2e/${file}`) }));
if (tests.length !== 123 || !/123 passed \(/.test(text) || /^\s*\d+ failed \(/m.test(text)) throw Error('Unexpected run result');
const sources = [
  'backend/src/modules/catalog/catalog.service.ts', 'backend/src/modules/catalog/development-preview.spec.ts',
  'frontend/app/components/AdminWorkspace.vue', 'frontend/app/pages/admin/development-preview.vue',
  'frontend/app/pages/checkout.vue', 'frontend/app/pages/favorites.vue', 'frontend/app/pages/recently-viewed.vue',
  'frontend/app/pages/utility/mobile/[id].vue', 'frontend/app/pages/utility/prepaid/[id].vue',
  'frontend/app/pages/games/[id]/index.vue', 'frontend/app/pages/games/[id]/review.vue',
  'frontend/app/pages/games/guide/[slug].vue', 'frontend/app/pages/support/[id].vue',
  'frontend/app/pages/check-in.vue', 'frontend/app/pages/referral.vue', 'frontend/app/pages/auth/session-expired.vue',
  'frontend/app/pages/admin/[section].vue', 'frontend/app/pages/admin/promotions.vue',
].map(file => ({ file, sha256: digest(file) }));
const logs = ['closure-all-r16.log', 'closure-build-r5.log', 'closure-typecheck-r2.log', 'backend-final.log']
  .map(name => ({ name, sha256: digest('.local-tools/post-full-sync/' + name) }));
const receipt = { scope: 'Guarded local synthetic browser regression, not full authenticated acceptance or an atomic action denominator.',
  browser: 'Chromium', passed: tests.length, failed: 0, backendTests: 612, sources, logs, tests };
fs.writeFileSync('reports/phase09/F10-CLOSURE-RECEIPT.json', JSON.stringify(receipt, null, 2) + '\n');
console.log(`Recorded ${tests.length} focused tests`);
