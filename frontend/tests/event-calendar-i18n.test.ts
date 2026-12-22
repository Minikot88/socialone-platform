import { mount } from '@vue/test-utils'
import { nextTick, shallowRef } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeI18n, messagesFor } from '../app/i18n'
import EventCalendar from '../app/features/activities/pages/EventCalendar.vue'
import { PublicKey, type PublicData } from '../app/public-data'
import type { Article } from '../app/services/market'

const article: Article = {
  slug: 'event', title: 'Bangkok December event', summary: 'Local calendar fixture', body: '',
  category: 'event', game: 'Example game', region: 'TH', source_url: null, verified: true,
  starts_at: '2026-11-30T17:40:00Z', ends_at: null, publish_at: '2026-11-30T00:00:00Z',
}
const dateOnly: Article = {
  ...article, slug: 'skin', title: 'January 2027 date-only skin', category: 'skin',
  starts_at: null, release_date: '2027-01-15',
}

async function mountCalendar(code: string) {
  const i18n = await makeI18n(code)
  const snapshot: PublicData = {
    locale: code, page: 'events', fixtures: true, catalog: { games: [], services: [] },
    shop: { products: [], recommended: [] }, articles: [article, dateOnly], faq: [], locales: [],
  }
  const page = mount(EventCalendar, {
    global: {
      plugins: [i18n], provide: { [PublicKey]: shallowRef(snapshot) }, stubs: { LocaleLink: true },
    },
  })
  return { i18n, page }
}

describe('Event calendar month controls', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-30T17:30:00Z'))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    ['en', 'December', 'Event year (Gregorian)'],
    ['th', 'ธันวาคม', 'เลือกปี ค.ศ.'],
    ['ar', 'ديسمبر', 'سنة الفعالية (ميلادية)'],
  ])('shows Gregorian month names in %s and starts in the correct Bangkok month', async (code, label, yearLabel) => {
    const { page } = await mountCalendar(code)
    const month = page.get<HTMLSelectElement>('select')
    const year = page.get<HTMLInputElement>('input[type="number"]')
    expect(month.element.value).toBe('12')
    expect(month.findAll('option')).toHaveLength(12)
    expect(month.get('option[value="12"]').text()).toBe(label)
    expect(year.element.labels?.[0].textContent?.trim()).toBe(yearLabel)
    expect(year.element.value).toBe('2026')
    expect(page.text()).toContain(article.title)
    expect(page.text()).not.toContain(dateOnly.title)
    page.unmount()
  })

  it('preserves a selected Gregorian year and month when localization changes', async () => {
    const { i18n, page } = await mountCalendar('en')
    const month = page.get<HTMLSelectElement>('select')
    const year = page.get<HTMLInputElement>('input[type="number"]')
    await month.setValue('01')
    await year.setValue('2027')
    expect(page.text()).toContain(dateOnly.title)
    expect(page.text()).toContain('2027-01-15')
    expect(page.text()).not.toContain(article.title)

    i18n.global.setLocaleMessage('ar', await messagesFor('ar'))
    i18n.global.locale.value = 'ar'
    await nextTick()
    expect(month.element.value).toBe('01')
    expect(year.element.value).toBe('2027')
    expect(month.get('option[value="01"]').text()).toBe('يناير')
    expect(page.text()).toContain(dateOnly.title)
    page.unmount()
  })

  it('keeps useful results for incomplete, empty, or invalid year input', async () => {
    const { page } = await mountCalendar('en')
    const year = page.get<HTMLInputElement>('input[type="number"]')
    for (const invalidYear of ['202', '', '0000', '10000', '2026.5']) {
      await year.setValue(invalidYear)
      expect(year.element.value).toBe('2026')
      expect(page.text()).toContain(article.title)
    }
    year.element.value = '2027'
    await year.trigger('keydown.enter')
    await page.get('select').setValue('01')
    expect(page.text()).toContain(dateOnly.title)
    page.unmount()
  })
})
