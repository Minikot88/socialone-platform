const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const hash = data => createHash('sha256').update(data).digest('hex');
function csv(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { field += '"'; i++; } else quoted = !quoted; }
    else if (c === ',' && !quoted) { row.push(field); field = ''; }
    else if (c === '\n' && !quoted) { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  const header = rows.shift(); return rows.filter(r => r.length === header.length).map(r => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}
const files = [
  'github-closure-r1.log',
  'closure-all-r16.log', 'market-main.log',
  'closure-browser-integrated.log', 'closure-seo-integrated.log',
  'closure-browser-r4.log', 'mobile-focused-r2.log', 'closure-browser-r5.log',
  'closure-browser-r10.log',
];
const receipts = files.map(name => {
  const bytes = fs.readFileSync(path.join('.local-tools/post-full-sync', name));
  const text = bytes.toString(bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf16le' : 'utf8').replace(/^\uFEFF/, '');
  const matches = [...text.matchAll(/^\s*ok\s+\d+\s+(?:\[[^\]]+\]\s+›\s+)?tests[\\/]+e2e[\\/]+([^:]+):\d+:\d+\s+›\s+(.+?)\s+\([\d.]+(?:ms|s)\)/gm)];
  if (!/\d+ passed \(/.test(text) || /^\s*\d+ failed \(/m.test(text)) throw Error('Non-passing receipt: ' + name);
  return { name, sha256: hash(bytes), tests: matches.map(m => ({ file: m[1], title: m[2].split(' › ').at(-1) })) };
});
const previous = csv(fs.readFileSync('reports/phase09/V49-BROWSER-ACTION-RETEST.csv', 'utf8'));
const failed = previous.filter(r => r.current_fixture_outcome === 'chromium:fail');
const cases = failed.map(r => {
  const hit = receipts.find(x => x.tests.some(t => t.file === r.original_file && t.title === r.original_title));
  const source = path.join('tests/e2e', r.original_file);
  return { file: r.original_file, title: r.original_title, outcome: hit ? 'PASS_SAME_TITLE_SCOPED' : 'NOT_RETESTED_IN_THESE_RUNS',
    receipt: hit?.name ?? null, testSourceSha256: hit && fs.existsSync(source) ? hash(fs.readFileSync(source)) : null };
});
const result = { scope: 'Exact historical file/title matches to passing focused synthetic Chromium tests; modified fixtures do not establish full workflow or canonical acceptance.',
  historicalFailed: failed.length, exactTitlePasses: cases.filter(x => x.receipt).length,
  receipts: receipts.map(({name, sha256, tests}) => ({name, sha256, passedTests: tests.length})), cases };
fs.writeFileSync('reports/phase09/FOCUSED-BROWSER-RETEST.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ historicalFailed: result.historicalFailed, exactTitlePasses: result.exactTitlePasses, receipts: result.receipts }));
