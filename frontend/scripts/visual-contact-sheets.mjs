import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../../', import.meta.url))
const require = createRequire(resolve(root, 'frontend/package.json'))
const sharp = require(require.resolve('sharp', { paths: [require.resolve('@nuxt/image')] }))
const targets = JSON.parse(readFileSync(resolve(root, 'frontend/qa/canonical-targets.json'), 'utf8'))
const output = resolve(root, '.local-tools/nuxt-visual-comparison-20261222')
mkdirSync(output, { recursive: true })
for (const theme of ['light', 'dark']) for (const width of [1440, 390]) {
  const rows = []
  for (let id = 1; id <= 110; id++) {
    if (!targets[id - 1]?.route) continue
    const reference = resolve(root, '.local-tools/v49-reference-20261222', theme + '-' + width + '-' + id + '.png')
    const application = resolve(root, '.local-tools/nuxt-visual-20261222', 'chromium-' + theme + '-' + id + '-' + width + '.png')
    if (existsSync(reference) && existsSync(application)) rows.push({ id, reference, application })
  }
  const w = width === 1440 ? 420 : 200
  const h = width === 1440 ? 263 : 433
  const count = width === 1440 ? 4 : 3
  for (let start = 0; start < rows.length; start += count) {
    const group = rows.slice(start, start + count)
    const layers = []
    for (const [index, row] of group.entries()) {
      for (const [column, file] of [row.reference, row.application].entries()) {
        const input = await sharp(file).resize(w, h, { fit: 'contain', background: '#12243c' }).png().toBuffer()
        layers.push({ input, left: column * w, top: index * (h + 22) + 22 })
      }
      const caption = Buffer.from('<svg width="' + (w * 2) + '" height="22"><text x="8" y="16" fill="white" font-size="13">#' + row.id + ' · Reference / Nuxt candidate</text></svg>')
      layers.push({ input: caption, left: 0, top: index * (h + 22) })
    }
    await sharp({ create: { width: w * 2, height: group.length * (h + 22), channels: 3, background: '#12243c' } })
      .composite(layers).png().toFile(resolve(output, theme + '-' + width + '-' + Math.floor(start / count) + '.png'))
  }
}
