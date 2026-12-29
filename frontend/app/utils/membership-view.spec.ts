import { describe, expect, it } from 'vitest'
import { checkInAllowed, legalSections, referralCodeFrom } from './membership-view'

describe('membership API view helpers', () => {
  it('reads referral codes without inventing a code', () => {
    expect(referralCodeFrom({ referral: { code: 'REAL-7K2' } })).toBe('REAL-7K2')
    expect(referralCodeFrom({ code: { code: 'LIVE-9Z' } })).toBe('LIVE-9Z')
    expect(referralCodeFrom({ code: null })).toBeUndefined()
    expect(referralCodeFrom(undefined)).toBeUndefined()
  })

  it('allows check-in only when the API explicitly allows it', () => {
    expect(checkInAllowed({ can_check_in: true })).toBe(true)
    expect(checkInAllowed({ can_check_in: false })).toBe(false)
    expect(checkInAllowed({ available: true, today: null })).toBe(true)
    expect(checkInAllowed({ available: true, today: { id: 'existing' } })).toBe(false)
    expect(checkInAllowed({ available: true, can_check_in: false })).toBe(false)
    expect(checkInAllowed({ available: false, can_check_in: true })).toBe(false)
    expect(checkInAllowed({ available: true, can_check_in: true, today: { id: 'existing' } })).toBe(false)
    expect(checkInAllowed({})).toBe(false)
  })

  it('extracts legal text as text sections and does not interpret markup', () => {
    expect(legalSections({ sections: [{ title: 'หัวข้อ', body: '<b>เนื้อหา</b>' }] })).toEqual([{ title: 'หัวข้อ', text: '<b>เนื้อหา</b>' }])
    expect(legalSections({ html: '<script>unsafe()</script>' })).toEqual([])
  })
})
