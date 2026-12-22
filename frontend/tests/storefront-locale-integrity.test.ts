import { describe, expect, it } from 'vitest'
import { locales, messagesFor } from '../app/i18n'

const keys = ['heroOffersEyebrow', 'heroNewsEyebrow'] as const

describe('Storefront eyebrow translations', () => {
  it('provides matching, non-empty translated values in every configured locale', async () => {
    expect(locales).toHaveLength(14)
    const packs = await Promise.all(locales.map(async ({ code }) => [code, await messagesFor(code)] as const))
    const english = packs.find(([code]) => code === 'en')?.[1].storefront as Record<string, string> | undefined
    expect(english).toBeDefined()

    for (const [code, messages] of packs) {
      const storefront = messages.storefront as Record<string, string>
      for (const key of keys) {
        expect(typeof storefront[key], `${code}.${key} exists`).toBe('string')
        expect(storefront[key]?.trim(), `${code}.${key} is non-empty`).toBeTruthy()
        if (code !== 'en') expect(storefront[key], `${code}.${key} is not an English leak`).not.toBe(english?.[key])
      }
    }
  })
})
