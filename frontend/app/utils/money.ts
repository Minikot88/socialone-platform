/** Formats integer minor units without converting monetary values to floating point. */
export function formatMinorUnits(minor: string | bigint, currency: string, locale = 'th-TH'): string {
  try {
    const value = typeof minor === 'bigint' ? minor : BigInt(minor)
    const currencyFormatter = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const digits = currencyFormatter.resolvedOptions().maximumFractionDigits ?? 2
    const scale = 10n ** BigInt(digits)
    const magnitude = value < 0n ? -value : value
    const whole = magnitude / scale
    const fraction = magnitude % scale
    const parts = [...new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).formatToParts(whole)]
    if (digits > 0) {
      const decimal = new Intl.NumberFormat(locale, { useGrouping: false }).formatToParts(1.1).find((part) => part.type === 'decimal')?.value ?? '.'
      const fractionText = fraction.toString().padStart(digits, '0')
      const lastNumberPart = parts.reduce((last, part, index) => part.type === 'integer' || part.type === 'group' ? index : last, -1)
      if (lastNumberPart >= 0) parts.splice(lastNumberPart + 1, 0, { type: 'decimal', value: decimal }, { type: 'fraction', value: fractionText })
    }
    if (value < 0n) {
      const minus = new Intl.NumberFormat(locale).formatToParts(-1).find((part) => part.type === 'minusSign')?.value ?? '-'
      parts.unshift({ type: 'minusSign', value: minus })
    }
    return parts.map((part) => part.value).join('')
  } catch {
    return '—'
  }
}
