/** Formats integer minor units without converting monetary values to floating point. */
export function formatMinorUnits(minor: string | bigint, currency: string, locale = 'th-TH', minorUnit?: number): string {
  try {
    const value = typeof minor === 'bigint' ? minor : BigInt(minor)
    const currencyFormatter = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const digits = minorUnit ?? currencyFormatter.resolvedOptions().maximumFractionDigits ?? 2
    if (!Number.isInteger(digits) || digits < 0 || digits > 4) return '—'
    const scale = BigInt(10) ** BigInt(digits)
    const magnitude = value < BigInt(0) ? -value : value
    const whole = magnitude / scale
    const fraction = magnitude % scale
    const parts = [...new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 }).formatToParts(whole)]
    if (digits > 0) {
      const decimal = new Intl.NumberFormat(locale, { useGrouping: false }).formatToParts(1.1).find((part) => part.type === 'decimal')?.value ?? '.'
      const fractionText = fraction.toString().padStart(digits, '0')
      const lastNumberPart = parts.reduce((last, part, index) => part.type === 'integer' || part.type === 'group' ? index : last, -1)
      if (lastNumberPart >= 0) parts.splice(lastNumberPart + 1, 0, { type: 'decimal', value: decimal }, { type: 'fraction', value: fractionText })
    }
    if (value < BigInt(0)) {
      const minus = new Intl.NumberFormat(locale).formatToParts(-1).find((part) => part.type === 'minusSign')?.value ?? '-'
      parts.unshift({ type: 'minusSign', value: minus })
    }
    return parts.map((part) => part.value).join('')
  } catch {
    return '—'
  }
}

/** Never infer a configured currency exponent when the master record is unavailable. */
export function formatConfiguredMinorUnits(minor: string, currency: string, units: Record<string, number>, locale = 'th-TH'): string {
  const digits = units[currency]
  if (digits === undefined) return /^-?\d+$/.test(minor) ? `${minor} ${currency} (minor units)` : '—'
  return formatMinorUnits(minor, currency, locale, digits)
}
