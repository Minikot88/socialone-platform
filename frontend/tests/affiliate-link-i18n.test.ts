import { describe, expect, it } from 'vitest'
import { locales, messagesFor } from '../app/i18n'
import source from '../i18n/locales/th/affiliateAdmin.json'

const english = {
  linkPolicy: 'Domain policy',
  linkAllowed: 'Allowed',
  linkBlocked: 'Blocked',
  linkUnchecked: 'Not checked',
  linkScope: 'Up to 200 recent offers. Domain policy does not confirm website availability.',
}

describe('Affiliate admin domain policy translations', () => {
  it.each(locales)('loads the policy and three distinct states in $code without fallback', async ({ code }) => {
    const { affiliateAdmin: copy } = await messagesFor(code) as Record<string, Record<string, string>>
    expect(Object.keys(copy).sort()).toEqual(Object.keys(source).sort())
    for (const [key, text] of Object.entries(english)) {
      expect(copy[key]?.trim(), key).toBeTruthy()
      if (code === 'en') expect(copy[key]).toBe(text)
      else expect(copy[key]).not.toBe(text)
    }
    expect(new Set([copy.linkAllowed, copy.linkBlocked, copy.linkUnchecked]).size).toBe(3)
    expect(copy.linkScope).toMatch(/200|٢٠٠/)
  })
})
