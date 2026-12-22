import { describe, expect, it } from 'vitest'

const appPacks = import.meta.glob('../i18n/locales/*/app.json', {
  eager: true,
  import: 'default',
}) as Record<string, Record<string, string>>

describe('localized app QA disclosure', () => {
  it('provides a concise disclosure for all 14 locales', () => {
    expect(Object.keys(appPacks)).toHaveLength(14)

    for (const [path, pack] of Object.entries(appPacks)) {
      expect(pack['001'], `${path} disclosure`).toBeTruthy()
      expect(pack['001']).toContain('QA')
      expect(pack['001']).not.toMatch(/synced|synchronized/i)
    }
  })

  it('uses the approved Thai and English wording', () => {
    expect(appPacks['../i18n/locales/th/app.json']['001'])
      .toBe('QA · แค็ตตาล็อกและข้อมูลตัวอย่าง · ไม่มีธุรกรรมจริง')
    expect(appPacks['../i18n/locales/en/app.json']['001'])
      .toBe('QA · Catalog and sample data · No live transactions')
  })
})
