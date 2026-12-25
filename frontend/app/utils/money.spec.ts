import { describe, expect, it } from 'vitest'
import { formatMinorUnits } from './money'

describe('formatMinorUnits', () => {
  it('formats THB minor units without floating-point conversion', () => {
    expect(formatMinorUnits('123456', 'THB')).toBe('฿1,234.56')
    expect(formatMinorUnits('900719925474099345', 'THB')).toBe('฿9,007,199,254,740,993.45')
  })

  it('preserves negative values and rejects invalid input safely', () => {
    expect(formatMinorUnits('-125', 'THB')).toBe('-฿1.25')
    expect(formatMinorUnits('not-money', 'THB')).toBe('—')
  })
})
