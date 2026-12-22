import { expect, it } from 'vitest'
import { contentStatus, intersectsMonth } from '../app/features/activities/services/content-status'
const now = new Date('2026-12-10T12:00:00Z')
const article = { verified: true, starts_at: '2026-12-10T05:00:00Z', ends_at: '2026-12-10T10:00:00Z' }
it('never shows expired official maintenance as currently available', () => {
  expect(contentStatus(article, now)).toBe('ended')
  expect(contentStatus({ ...article, verified: false }, now)).toBe('unverified')
  expect(contentStatus({ ...article, starts_at: '2026-12-11T05:00:00Z', ends_at: null }, now)).toBe('upcoming')
})
it('retains date-only official schedules without assigning a sale time', () => {
  const dates = { starts_at: null, ends_at: null, release_date: '2026-12-02', sale_end_date: '2027-01-25' }
  expect(contentStatus({ ...dates, verified: true }, now)).toBe('available')
  expect(intersectsMonth(dates, '2027-01')).toBe(true)
  expect(intersectsMonth(dates, '2027-02')).toBe(false)
  expect(contentStatus({ ...dates, verified: true }, new Date('2027-01-26T12:00:00Z'))).toBe('ended')
})
it('unknown start date remains unverified rather than implying a current sale', () => {
  expect(contentStatus({ verified: true, starts_at: null, ends_at: null }, now)).toBe('unverified')
})
it('changes date-only status at Bangkok midnight with an inclusive end date', () => {
  const dates = { verified: true, starts_at: null, ends_at: null, release_date: '2026-12-31', sale_end_date: '2026-12-31' }
  expect(contentStatus(dates, new Date('2026-12-30T16:59:59Z'))).toBe('upcoming')
  expect(contentStatus(dates, new Date('2026-12-30T17:00:00Z'))).toBe('available')
  expect(contentStatus(dates, new Date('2026-12-31T16:59:59Z'))).toBe('available')
  expect(contentStatus(dates, new Date('2026-12-31T17:00:00Z'))).toBe('ended')
})
it('places exact-time events in their Bangkok calendar month', () => {
  expect(intersectsMonth({ starts_at: '2026-11-30T23:00:00Z', ends_at: null }, '2026-12')).toBe(true)
})
