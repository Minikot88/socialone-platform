import { describe, expect, it } from 'vitest'
import { locales, makeI18n } from '../app/i18n'

const countLabels: Record<string, string> = {
  th: 'รายการ',
  en: 'items',
  'zh-hans': '项',
  'zh-hant': '項',
  ja: '件',
  ko: '건',
  id: 'entri',
  ms: 'entri',
  vi: 'mục',
  es: 'elementos',
  pt: 'itens',
  fr: 'éléments',
  de: 'Einträge',
  ar: 'عناصر',
}

describe('Admin Center and Affiliate Admin result counts', () => {
  it.each(locales)('renders the $code count unit without fallback', async ({ code }) => {
    const { global } = await makeI18n(code)
    expect(global.te('adminCenter.itemCount', code)).toBe(true)
    expect(global.t('adminCenter.itemCount')).toBe(countLabels[code])
  })
})
