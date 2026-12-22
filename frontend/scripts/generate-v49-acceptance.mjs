import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const report = JSON.parse(readFileSync(new URL('qa-artifacts/v49-frontend-refinement-20261222/v49-browser-qa.json', root), 'utf8'))
const routeMatrix = readFileSync(new URL('V49_ROUTE_MATRIX.md', root), 'utf8')
const screens = [...routeMatrix.matchAll(/^\| (\d+) \| (user|admin) \| \[([^\]]+)\]/gm)]
  .map(([, id, role, title]) => ({ id: Number(id), role, title }))
if (screens.length !== 110 || report.cases !== 3740) throw new Error('Incomplete acceptance evidence')
const failures = report.failures
const write = (name, lines) => writeFileSync(new URL(name, root), lines.join('\n') + '\n')
const source = 'Evidence: `qa-artifacts/v49-frontend-refinement-20261222/v49-browser-qa.json`.'
write('V49_SCREEN_ACCEPTANCE.md', [
  '# Screen acceptance', '', source, '',
  'Layout checks cover heading, controls, theme, viewport and document overflow. Workflow acceptance requires separate action evidence.', '',
  '| ID | Role | Screen | Layout cases passed / 34 |', '|---:|---|---|---:|',
  ...screens.map(s => `| ${s.id} | ${s.role} | ${s.title} | ${34 - failures.filter(f => f.id === s.id).length} |`),
])
write('V49_RESPONSIVE_ACCEPTANCE.md', [
  '# Responsive acceptance', '', source, '',
  '| Theme | Viewport | Passed / 110 | Failed IDs |', '|---|---|---:|---|',
  ...report.themes.flatMap(theme => report.viewports.map(size => {
    const width = Number(size.split('x')[0])
    const failed = failures.filter(f => f.theme === theme && f.width === width).map(f => f.id)
    return `| ${theme} | ${size} | ${110 - failed.length} | ${failed.join(', ') || '—'} |`
  })), '',
  'Checks cover document overflow, viewport width, heading, theme and reachable controls. Visual quality and every interaction require separate review.',
])
write('V49_ACTION_ACCEPTANCE.md', [
  '# Action acceptance', '', source, '',
  '| Browser scenario | Result |', '|---|---|',
  ...report.actionResults.map(a => `| ${a.name} | ${a.ok ? 'PASS' : 'FAIL'} |`), '',
  'The canonical Vitest action matrix covers 33 admin CRUD scenarios and selected user flows. The handoff action inventory includes additional controls and events that still require individual browser verification.',
])
console.log(`Wrote acceptance matrices in ${fileURLToPath(root)}`)
