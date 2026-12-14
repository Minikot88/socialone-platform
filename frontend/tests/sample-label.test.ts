import { describe, expect, it } from 'vitest'
import { pendingLabel, priceReviewLabel, sampleLabel, syncLabel, syncedPackagesLabel, unavailableLabel } from '../src/services/sample-label'

const locales = ['th', 'en', 'zh-Hans', 'zh-Hant', 'ja', 'ko', 'id', 'ms', 'vi', 'es', 'pt', 'fr', 'de', 'ar']
const labels = [sampleLabel, syncLabel, unavailableLabel, pendingLabel, priceReviewLabel]

describe('localized status labels', () => {
  it('returns concise non-empty strings for all 14 locales', () => {
    for (const locale of locales) {
      for (const label of labels) {
        expect(label(locale).trim(), `${locale} label`).not.toBe('')
      }
      expect(syncedPackagesLabel(locale, 12).trim(), `${locale} synced package label`).not.toBe('')
    }
  })

  it('preserves the Thai source labels', () => {
    expect(sampleLabel('th')).toBe('ข้อมูลตัวอย่าง · ภาพประกอบ')
    expect(syncLabel('th')).toBe('ซิงก์ล่าสุด')
    expect(unavailableLabel('th')).toBe('ยังไม่พร้อมให้บริการ')
    expect(pendingLabel('th')).toBe('รอตรวจสอบก่อนเผยแพร่')
    expect(priceReviewLabel('th')).toBe('กำลังตรวจสอบราคา')
    expect(syncedPackagesLabel('th', 12)).toBe('12 แพ็กเกจ · รออนุมัติราคา')
  })

  it('resolves case-insensitive BCP 47 locale aliases to their language pack', () => {
    expect(sampleLabel('zh-Hans-CN')).toBe(sampleLabel('zh-Hans'))
    expect(syncLabel('ZH-hant-TW')).toBe(syncLabel('zh-Hant'))
    expect(unavailableLabel('en-US')).toBe(unavailableLabel('en'))
    expect(pendingLabel('ar-EG')).toBe(pendingLabel('ar'))
  })

  it('falls back to English for unknown and empty locale values', () => {
    expect(sampleLabel('xx-YY')).toBe(sampleLabel('en'))
    expect(syncLabel('')).toBe(syncLabel('en'))
    expect(unavailableLabel('not_a_locale')).toBe(unavailableLabel('en'))
    expect(pendingLabel('unknown')).toBe(pendingLabel('en'))
  })
})
