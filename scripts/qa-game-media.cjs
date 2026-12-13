const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const sharp = require('../.local-tools/game-media/node_modules/sharp')
const base = path.resolve(__dirname, '..')
const reports = path.join(base, 'reports/private/game-images')
const folder = path.join(base, 'data/qa-game-media')
const digest = buffer => createHash('sha256').update(buffer).digest('hex')
async function prepare() {
  const { originals } = JSON.parse(fs.readFileSync(path.join(reports, 'a02-originals-map.json')))
  fs.mkdirSync(folder, {recursive: true})
  const manifest = []
  for (const item of originals) {
    // FC Online M artwork is inconsistent with the FC Mobile Points/Silver offer.
    if (item.product_codes.includes('FIFA-M')) continue
    const hash = item.original_sha256
    if (!/^[a-f0-9]{64}$/.test(hash)) throw Error('Invalid source digest')
    const original = fs.readFileSync(path.join(reports, 'a02-originals', hash + ({PNG: '.png', WEBP: '.webp', JPEG: '.jpg'})[item.format]))
    if (digest(original) !== hash) throw Error('Source changed')
    const image = sharp(original, {limitInputPixels: 36000000, failOn: 'warning'})
    const meta = await image.metadata()
    if (meta.width !== item.width || meta.height !== item.height || (meta.pages || 1) > 1) throw Error('Unexpected source ' + hash)
    const width = Math.min(960, meta.width)
    const variants = []
    for (const w of [...[160,320,640].filter(n => n < width),width]) {
      const name = hash + '-' + w + '.webp'
      const bytes = await image.clone().resize({width: w, withoutEnlargement: true}).webp({quality: 90, effort: 5}).toBuffer()
      const variant = await sharp(bytes).metadata()
      if (variant.width !== w || variant.format !== 'webp') throw Error('Invalid output')
      const target = path.join(folder, name)
      if (!fs.existsSync(target) || digest(fs.readFileSync(target)) !== digest(bytes)) {
        fs.writeFileSync(target + '.part', bytes)
        fs.renameSync(target + '.part', target)
      }
      variants.push({name, width:w, height:variant.height, bytes:bytes.length, sha256:digest(bytes)})
    }
    manifest.push({...item, variants})
  }
  fs.writeFileSync(path.join(reports, 'resized.json'), JSON.stringify(manifest, null, 2))
  console.log(manifest.length, 'originals,', manifest.flatMap(x => x.variants).length, 'WebP variants')
}
prepare().catch(error => { console.error(error); process.exitCode = 1 })
