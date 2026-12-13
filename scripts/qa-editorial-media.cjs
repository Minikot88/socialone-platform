const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const sharp = require('../.local-tools/game-media/node_modules/sharp')
const root = path.resolve(__dirname,'..')
const source = path.join(root,'reports/private/game-images/a12-editorial')
const output = path.join(root,'frontend/src/assets/editorial')
async function generate() {
  const data = fs.readFileSync(path.join(source,'manifest.json'))
  if (createHash('sha256').update(data).digest('hex') !== '051cdfecf8eceb6f02e06c499cce0ab3696edef9b7b384ba3b273cee23401c6e') throw Error('Unreviewed photos')
  fs.mkdirSync(output,{recursive:true})
  for (const entry of JSON.parse(data)) {
    const bytes = fs.readFileSync(path.join(source,entry.file))
    if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256) throw Error(entry.slug)
    for (const width of [320,640]) {
      const file = entry.slug + (width === 320 ? '-320' : '') + '.webp'
      await sharp(bytes).resize({width}).webp({quality:85}).toFile(path.join(output,file))
    }
  }
  fs.writeFileSync(path.join(output,'sources.json'),data)
}
generate().catch(error => { console.error(error);process.exitCode = 1 })
