import { readFileSync, writeFileSync } from 'node:fs'

const inventoryUrl = new URL('../../zip/socialone-handoff-v49/docs/screen-inventory.json', import.meta.url)
const registryUrl = new URL('../app/features/reference-review/v49/screen-registry.ts', import.meta.url)
const outputUrl = new URL('../V49_ROUTE_MATRIX.md', import.meta.url)
const inventory = JSON.parse(readFileSync(inventoryUrl, 'utf8'))
const registry = readFileSync(registryUrl, 'utf8')
const targetBlock = registry.match(/const targets = \[([\s\S]*?)\] as const/)

if (!targetBlock) throw new Error('Unable to read V49 targets from screen-registry.ts')

const targets = [...targetBlock[1].matchAll(/'([^']+)'/g)].map(match => match[1])
if (inventory.screens.length !== 110 || targets.length !== 110) {
  throw new Error(`Expected 110 screens and targets; found ${inventory.screens.length}/${targets.length}`)
}

const roleFor = id => ((id >= 72 && id <= 102) || id >= 109 ? 'admin' : 'user')
const rows = inventory.screens.map((screen, index) => {
  const fields = screen.items.length ? screen.items.join(' · ') : 'Renderer-specific'
  return `| ${screen.id} | ${roleFor(screen.id)} | [${screen.title}](/preview/v49/${screen.id}) | \`${targets[index]}\` | ${screen.type} | ${fields.replaceAll('|', '\\|')} |`
})

const document = `# SocialOne V49 — Canonical Route Matrix

Generated from the verified Version 49 screen inventory and the frontend registry. The canonical review route is \`/preview/v49/:screenId\`; the workflow target is the reusable renderer key used by the existing preview application.

- Total: 110 canonical routes
- User: 77 routes (1–71, 103–108)
- Admin: 33 routes (72–102, 109–110)
- UI Review index: \`/preview/v49\`
- Frontend-only: all mutable behavior uses the V49 mock repositories; no provider or production transaction is invoked.

| ID | Role | Canonical route | Workflow target | Type | Inventory fields/content |
|---:|---|---|---|---|---|
${rows.join('\n')}

## Inline administration contexts

The twelve inline administration variants remain contexts inside the existing catalog/workflow views rather than additional canonical IDs. They reuse the same mock catalog state and do not increase the canonical count beyond 110.

## Maintenance

Run \`pnpm --dir frontend v49:matrix\` after changing either the handoff inventory or \`app/features/reference-review/v49/screen-registry.ts\`. Generation fails unless both sources still contain exactly 110 entries.
`

writeFileSync(outputUrl, document)
console.log(`Wrote ${rows.length} V49 routes to ${outputUrl.pathname}`)
