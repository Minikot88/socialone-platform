import { describe, expect, it } from 'vitest'
import { locales, makeI18n } from '../app/i18n'

const cartMessages = import.meta.glob<Record<string, string>>('../i18n/locales/*/shopCart.json', {
  eager: true, import: 'default',
})
const statusKeys = [
  'priceChanged', 'stockChanged', 'paymentSuccess', 'walletAndStockReserved', 'stockReserved',
  'reserveTestCredit', 'heldTestCredit', 'lastReportedHeldTestCredit', 'stockHoldExpired',
]
const keys = [
  ...Array.from({ length: 16 }, (_, index) => String(index + 1).padStart(3, '0')),
  ...statusKeys,
]
const placeholders: Record<string, string[]> = {
  paymentSuccess: ['id'],
  heldTestCredit: ['amount'],
  lastReportedHeldTestCredit: ['amount'],
}

describe('Shop cart localization', () => {
  it('registers a cart pack for each of the 14 supported locales', () => {
    expect(locales).toHaveLength(14)
    expect(Object.keys(cartMessages).sort()).toEqual(
      locales.map(({ code }) => `../i18n/locales/${code}/shopCart.json`).sort(),
    )
  })

  it.each(locales.map(({ code }) => code))('resolves all cart messages in %s without fallback', async code => {
    const pack = cartMessages[`../i18n/locales/${code}/shopCart.json`]
    expect(Object.keys(pack).sort()).toEqual([...keys].sort())
    expect(pack.lastReportedHeldTestCredit).not.toBe(pack.heldTestCredit)

    const { global: i18n } = await makeI18n(code)
    const values: Record<string, string> = { id: '71234', amount: '1,234.50 THB' }
    for (const key of keys) {
      const translation = pack[key]
      const path = `shopCart.${key}`
      expect(translation.trim(), path).not.toBe('')
      expect(Array.from(translation.matchAll(/\{([^{}]+)\}/g), match => match[1]), path)
        .toEqual(placeholders[key] ?? [])
      expect(i18n.te(path, code), path).toBe(true)
      expect(i18n.t(path, values), path).toBe(translation.replace(/\{([^{}]+)\}/g, (_, name) => values[name]))
    }
  })
})
