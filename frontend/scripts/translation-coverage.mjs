import { readdir, readFile } from 'node:fs/promises'

const root = new URL('../i18n/locales/', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'))

async function readPack(locale) {
  const folder = new URL(locale + '/', root)
  const keys = new Map()
  function flatten(value, prefix) {
    if (typeof value === 'string') keys.set(prefix, value)
    else if (value && typeof value === 'object') {
      for (const [key, entry] of Object.entries(value)) flatten(entry, prefix + '.' + key)
    }
  }
  for (const filename of await readdir(folder)) {
    if (!filename.endsWith('.json')) continue
    flatten(JSON.parse(await readFile(new URL(filename, folder), 'utf8')), filename.slice(0, -5))
  }
  return keys
}

function resolve(pack, key, visited = new Set()) {
  if (visited.has(key)) return undefined
  const value = pack.get(key)
  const linked = value?.match(/^@:(\S+)$/)
  if (!linked) return value?.trim() || undefined
  visited.add(key)
  return resolve(pack, linked[1], visited)
}

const placeholders = value => [...new Set([...value.matchAll(/\{([\w]+)\}/g)].map(match => match[1]))].sort().join(',')
const source = await readPack('th')
const summary = []
const missingByPack = new Map()
for (const { code, htmlLang } of manifest) {
  const pack = await readPack(code)
  const missing = new Map()
  const invalid = []
  let covered = 0
  for (const key of [...source.keys()].sort()) {
    const target = resolve(pack, key)
    if (!target) {
      const module = key.split('.')[0]
      if (!missing.has(module)) missing.set(module, [])
      missing.get(module).push(key.slice(module.length + 1))
    } else if (placeholders(target) !== placeholders(resolve(source, key) || '')) {
      invalid.push(key)
    } else covered++
  }
  const gaps = source.size - covered
  summary.push(`| ${htmlLang} | ${covered}/${source.size} | ${(covered / source.size * 100).toFixed(1)}% | ${gaps} |`)
  if (gaps) {
    const detail = [...missing].map(([module, keys]) =>
      `- \`${module}\` (${keys.length}) — ${keys.map(key => '\`' + key + '\`').join(', ')}`).join('\n') +
      (invalid.length ? '\n- Interpolation mismatch — ' + invalid.join(', ') : '')
    const languages = missingByPack.get(detail) || []
    languages.push(htmlLang)
    missingByPack.set(detail, languages)
  }
}

process.stdout.write([
  '# SocialOne — Translation Coverage',
  'คำสั่งสร้างรายงานจากรากโปรเจกต์ \`node frontend/scripts/translation-coverage.mjs\`',
  'นับข้อความที่มีใน Language Pack ภาษาไทยเป็นฐาน ข้อความที่มีค่า แกะลิงก์ได้ และมีตัวแปรตรงกับต้นฉบับนับเป็น Covered ตัวเลขนี้วัดความครบของคีย์ในคลังข้อความ การตรวจภาษาทีละข้อความยังแยกจากตัวเลขนี้',
  '## Vue I18n',
  ['| ภาษา | Covered | Coverage | ขาดหรือรูปแบบไม่ตรง |', '|---|---:|---:|---:|', ...summary].join('\n'),
  '## เนื้อหา CMS และข้อความนอกคลัง',
  [
    '- Admin Center → SEO และคำแปล แสดงคีย์เนื้อหาและสถานะที่ยังขาดแยกตามภาษา โดยอ่านจากฐานที่เปิดอยู่',
    '- ราคาและเครดิตเป็น THB จากระบบต้นทาง ชื่อเกม ชื่อสกิน UID และ SKU ต้องใช้ค่าต้นทาง',
    '- คำอธิบายสินค้า ข่าว FAQ คู่มือการชำระเงิน และคำแปลข้อกำหนดยังขึ้นกับเนื้อหาที่มีจริงและผลตรวจของ Admin',
    '- ข้อความ API รายกรณี ชื่อการแจ้งเตือนจากข้อมูลจริง อีเมลธุรกรรม ข้อความที่ยังฝังใน Vue และหน้า Legacy อยู่นอกตัวหารนี้',
  ].join('\n'),
  '## คีย์ที่ยังขาด',
  ...[...missingByPack].map(([detail, languages]) => '### ' + languages.join(', ') + '\n\n' + detail + '\n'),
].join('\n\n') + '\n')
