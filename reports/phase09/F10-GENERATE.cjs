// Static source candidates and retained evidence are deliberately separate ledgers.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../..');
const input = p => fs.readFileSync(path.join(root, p), 'utf8');
const hash = s => createHash('sha256').update(s).digest('hex');
const out = (p, s) => fs.writeFileSync(path.join(__dirname, p), s);
const { parse } = createRequire(path.join(root, 'frontend/package.json'))('vue/compiler-sfc');
const spec = input('tests/e2e/v49-screen-matrix.spec.ts');
const screens = [...spec.matchAll(/^\s*\[(\d+), [\x22\x60]([^\x22\x60]+)[\x22\x60]\],$/gmu)]
  .map(([, id, url]) => ({ id: Number(id), url: url.replaceAll('${nil}', '00000000-0000-0000-0000-000000000000') }));
if (screens.length !== 110 || new Set(screens.map(s => s.id)).size !== 110) throw Error('Screen inventory changed');
const pages = path.join(root, 'frontend/app/pages');
const routes = fs.readdirSync(pages, { recursive: true, withFileTypes: true }).filter(e => e.isFile() && e.name.endsWith('.vue')).map(e => {
  const file = path.join(e.parentPath, e.name);
  const parts = path.relative(pages, file).replace(/\.vue$/u, '').split(/[\\/]/u);
  if (parts.at(-1) === 'index') parts.pop();
  return { file, parts, priority: parts.filter(p => !p.startsWith('[')).length };
}).sort((a,b) => b.priority-a.priority);
const evidence = JSON.parse(input('reports/phase09/V49-ACTION-ACCEPTANCE.json')).actions;
const sources = new Map();
for (const s of screens) {
  const parts = s.url.split('?')[0].split('/').filter(Boolean);
  const route = routes.find(r => r.parts.length === parts.length && r.parts.every((p,i) => p.startsWith('[') || p === parts[i]));
  if (!route) throw Error('Unmapped screen ' + s.id);
  const file = path.relative(root, route.file).replaceAll('\\', '/');
  if (!sources.has(file)) sources.set(file, { ids: [], source: input(file) });
  sources.get(file).ids.push(s.id);
}
const csv = rows => rows.map(row => row.map(v => '"' + String(v ?? '').replaceAll('"','""') + '"').join(',')).join('\n') + '\n';
const controls = [['candidate_id','screen_ids','source','source_sha256','line','tag','bindings','role_state','verification']];
for (const [file, { ids, source }] of sources) {
  const sha = hash(source), { descriptor, errors } = parse(source, { filename: file });
  if (errors.length) throw Error('Parse failure: ' + file);
  let ordinal = 0;
  function visit(n) {
    if (n.type === 1) {
      const props = n.props.filter(p => (p.type === 7 && (['on','model'].includes(p.name) || (p.name === 'bind' && ['to','href','action'].includes(p.arg?.content)))) || (p.type === 6 && ['to','href','action'].includes(p.name)));
      if (/^(a|button|form|input|select|textarea|summary|NuxtLink)$/iu.test(n.tag) || props.length) {
        ordinal++;
        controls.push([hash(file + ':' + ordinal).slice(0,16), ids.sort((a,b)=>a-b).join('|'), file, sha, n.loc.start.line, n.tag,
          props.map(p=>p.loc.source).join(' | '), 'requires runtime classification', 'UNVERIFIED_CANDIDATE']);
      }
    }
    for (const c of n.children ?? []) visit(c);
  }
  if (descriptor.template?.ast) visit(descriptor.template.ast);
}
const cases = [['action_id','screen_id','role','state','expected','actual','result','receipt','receipt_sha256','test']];
for (const e of evidence) cases.push([e.actionId,e.screenId,e.role,e.preconditions,e.expectedBehavior,e.actualBehavior,e.result,e.evidence?.receipt,e.evidence?.receiptSha256,e.evidence?.test]);
out('F10-CONTROL-CANDIDATES.csv',csv(controls));
out('F10-RETAINED-ACTIONS.csv',csv(cases));
const crosswalk = [['screen_id','route','page_source','static_candidate_ids','retained_action_ids','role_state_evidence','coverage']];
for (const screen of [...screens].sort((a,b)=>a.id-b.id)) {
  const entry = [...sources].find(([,v]) => v.ids.includes(screen.id));
  const ids = controls.slice(1).filter(r => String(r[1]).split('|').includes(String(screen.id))).map(r=>r[0]);
  const retained = evidence.filter(e=>e.screenId===screen.id);
  crosswalk.push([screen.id,screen.url,entry?.[0],ids.join('|'),retained.map(e=>e.actionId).join('|'),
    retained.map(e=>`${e.role}: ${e.preconditions}`).join(' | '), 'PARTIAL_REQUIRES_ACTION_VERIFICATION']);
}
out('F10-SCREEN-CROSSWALK.csv',csv(crosswalk));
out('F10-COUNTS.json',JSON.stringify({ screens: screens.length, distinctPageSources: sources.size, staticCandidates: controls.length-1,
  retainedEvidenceCases: evidence.length, screensWithRetainedEvidence: new Set(evidence.map(e=>e.screenId)).size,
  screenSpecSha256: hash(spec), evidenceSha256: hash(input('reports/phase09/V49-ACTION-ACCEPTANCE.json')) },null,2)+'\n');
