import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../', import.meta.url))
const source = resolve(root, 'zip/socialone-handoff-v49/mockup-v49/dist')
const entries = []
for (const file of readdirSync(source).filter(name => name.endsWith('.js')).sort()) {
  const text = readFileSync(resolve(source, file), 'utf8')
  const tokens = new Set()
  for (const match of text.matchAll(/data-(action|form)=["']([^"'`$<>]+)["']/g)) {
    const [, kind, value] = match
    if (value && /^[a-zA-Z0-9_:/.-]+$/.test(value)) tokens.add(kind + ':' + value)
  }
  for (const match of text.matchAll(/(?:action|actionName)\s*={2,3}\s*['"]([a-zA-Z0-9_:/.-]+)['"]/g))
    tokens.add('handler:' + match[1])
  for (const token of [...tokens].sort()) entries.push({ actionId: 'V49:' + file + ':' + token, result: 'NOT_VERIFIED' })
}
writeFileSync(resolve(root, 'frontend/qa/v49-action-candidates.json'), JSON.stringify({
  scope: 'Static literal candidates only. Dynamic actions, navigation, forms and delegated events require manual inventory.',
  count: entries.length, entries,
}, null, 2) + '\n')
console.log(entries.length)
