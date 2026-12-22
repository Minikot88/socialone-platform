import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BusinessPages from '../app/features/support/pages/BusinessPages.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import { PublicKey, type PublicData } from '../app/public-data'

const blankSnapshot = (locale: string, page: string): PublicData => ({
  locale, page, fixtures: false, catalog: { games: [], services: [] },
  shop: { products: [], recommended: [] }, articles: [], faq: [], locales: [],
  translation: null,
})

afterEach(() => vi.restoreAllMocks())

describe('business and policy pages', () => {
  it('has reviewed locale keys for page copy and browser preference feedback', async () => {
    const required = ['about', 'contact', 'terms', 'privacy', 'cookies', 'refunds', 'warranty', 'payments', 'gameCodeDelivery']
    for (const locale of locales) {
      const messages = await messagesFor(locale.code)
      expect(messages.businessPages.saveSuccess, locale.code).toBeTruthy()
      expect(messages.businessPages.saveFailure, locale.code).toBeTruthy()
      for (const page of required) {
        expect(messages.businessPages.page[page].title, `${locale.code}.${page}.title`).toBeTruthy()
        expect(messages.businessPages.page[page].description, `${locale.code}.${page}.description`).toBeTruthy()
        expect(messages.businessPages.page[page].pending, `${locale.code}.${page}.pending`).toBeTruthy()
      }
    }
  })

  it('renders localized policy titles and pending facts without local/test wallet copy', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/:locale/:pathMatch(.*)*', component: BusinessPages },
    ] })
    await router.push('/en/policies/payments')
    const snapshot = shallowRef(blankSnapshot('en', 'policies/payments'))
    const wrapper = mount(BusinessPages, { global: {
      plugins: [router, createPinia(), await makeI18n('en')], components: { LocaleLink },
      provide: { [PublicKey]: snapshot },
    } })
    await flushPromises()
    const pageText = wrapper.text()
    const copy = (await messagesFor('en')).businessPages.page.payments
    expect(wrapper.get('h1').text()).toBe(copy.title)
    expect(pageText).toContain(copy.description)
    expect(pageText).toContain(copy.pending)
    expect(pageText).not.toMatch(/SocialOne Local|Test Wallet|test credit|เครดิตทดลอง/i)
    const messages = await messagesFor('en')
    expect(wrapper.findAll('nav a').some(link => link.text() === messages.businessPages.page.about.title)).toBe(true)
    wrapper.unmount()
  })

  it('announces localized browser preference save success and failure', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/:locale/:pathMatch(.*)*', component: BusinessPages },
    ] })
    await router.push('/en/policies/cookies')
    const wrapper = mount(BusinessPages, { global: {
      plugins: [router, createPinia(), await makeI18n('en')], components: { LocaleLink },
      provide: { [PublicKey]: shallowRef(blankSnapshot('en', 'policies/cookies')) },
    } })
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="status"]').text()).toBe((await messagesFor('en')).businessPages.saveSuccess)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('denied', 'QuotaExceededError') })
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toBe((await messagesFor('en')).businessPages.saveFailure)
    wrapper.unmount()
  })
})
