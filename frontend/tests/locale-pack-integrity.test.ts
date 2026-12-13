import { describe, expect, it } from 'vitest'
import { locales, messagesFor } from '../src/i18n'

function flatten(value: unknown, path = ''): Record<string, string> {
  if (typeof value === 'string') {
    if (!value.trim()) throw new Error(`Blank translation at ${path}`)
    return { [path]: value }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Unexpected entry at ${path}`)
  return Object.fromEntries(Object.entries(value).flatMap(([key, child]) =>
    Object.entries(flatten(child, path ? `${path}.${key}` : key))))
}

function parameters(value: string) {
  return (value.match(/\{[\w.]+\}/gu) ?? []).sort()
}

describe('Native message packs before Vue I18n fallback', () => {
  it('loads every Thai message directly in all configured locales with the same parameters', async () => {
    const reference = flatten(await messagesFor('th'))
    const paths = Object.keys(reference).sort()
    expect(locales).toHaveLength(14)
    expect(new Set(locales.map(item => item.code)).size).toBe(locales.length)
    expect(paths).toContain('walletDeposits.001')
    expect(paths).toContain('providerCatalog.037')
    for (const { code } of locales) {
      const actual = flatten(await messagesFor(code))
      expect(Object.keys(actual).sort(), code).toEqual(paths)
      const mismatches = paths.filter(key =>
        parameters(actual[key]!).join(',') !== parameters(reference[key]!).join(','))
      expect(mismatches, `${code} substitutions`).toEqual([])
      if (code !== 'th') {
        const thai = paths.filter(key => /[\u0E01-\u0E5B]/u.test(actual[key]!))
        expect(thai, `${code} untranslated Thai`).toEqual([])
      }
    }
  }, 30000)
})
