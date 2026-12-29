import { describe, expect, it } from 'vitest'
import { formatConfiguredMinorUnits, formatMinorUnits } from './money'

describe('formatMinorUnits', () => {
  it('formats THB minor units without floating-point conversion', () => {
    expect(formatMinorUnits('123456', 'THB')).toBe('฿1,234.56')
    expect(formatMinorUnits('900719925474099345', 'THB')).toBe('฿9,007,199,254,740,993.45')
  })

  it('preserves negative values and rejects invalid input safely', () => {
    expect(formatMinorUnits('-125', 'THB')).toBe('-฿1.25')
    expect(formatMinorUnits('not-money', 'THB')).toBe('—')
  })

  it('uses the currency minor-unit precision for zero- and three-decimal currencies', () => {
    expect(formatMinorUnits('123', 'JPY', 'en-US')).toBe('¥123')
    expect(formatMinorUnits('1234', 'KWD', 'en-US')).toContain('1.234')
  })

  it('uses configured precision even when it differs from the currency default', () => {
    expect(formatConfiguredMinorUnits('1234', 'THB', { THB: 3 }, 'en-US')).toContain('1.234')
    expect(formatConfiguredMinorUnits('1234', 'THB', {})).toBe('1234 THB (minor units)')
    expect(formatConfiguredMinorUnits('bad', 'THB', {})).toBe('—')
    expect(formatConfiguredMinorUnits('1234', 'THB', { THB: 5 })).toBe('—')
  })
})
