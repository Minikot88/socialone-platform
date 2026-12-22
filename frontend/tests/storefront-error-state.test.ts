import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import { PublicKey } from '../app/public-data'
import Storefront from '../app/features/catalog/pages/Storefront.vue'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, money: (value: number) => String(value) }))

it('shows a localized catalog-unavailable state instead of exposing a raw API 404', async () => {
  apiMock.mockReset().mockRejectedValue(new Error('ไม่พบหน้า'))
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: Storefront }] })
  await router.push('/th/')
  const wrapper = mount(Storefront, { global: {
    plugins: [router, createPinia(), await makeI18n('th')],
    components: { LocaleLink },
    provide: { [PublicKey]: shallowRef(undefined) },
  } })

  await flushPromises()

  const alert = wrapper.get('[role="alert"]')
  expect(alert.text()).toContain('แค็ตตาล็อก')
  expect(alert.text()).not.toContain('ไม่พบหน้า')
  expect(wrapper.find('.all-games-section').exists()).toBe(false)
  expect(wrapper.find('.empty-panel').exists()).toBe(false)
  wrapper.unmount()
})

it('keeps truthful empty-catalog panels when all storefront APIs succeed with no records', async () => {
  apiMock.mockReset()
    .mockResolvedValueOnce({ items: [] })
    .mockResolvedValueOnce({ products: [], recommended: [] })
    .mockResolvedValueOnce({ articles: [] })
    .mockResolvedValueOnce({ games: [] })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: Storefront }] })
  await router.push('/th/')
  const wrapper = mount(Storefront, { global: {
    plugins: [router, createPinia(), await makeI18n('th')],
    components: { LocaleLink },
    provide: { [PublicKey]: shallowRef(undefined) },
  } })

  await flushPromises()

  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  expect(wrapper.find('.all-games-section').exists()).toBe(true)
  expect(wrapper.text()).toContain('ยังไม่มีโปรโมชั่นที่เปิดใช้งาน')
  expect(wrapper.text()).toContain('ยังไม่มีข้อมูลสกินที่ยืนยันแล้ว')
  expect(wrapper.text()).toContain('ยังไม่มีกิจกรรมเกมที่ยืนยันแล้ว')
  wrapper.unmount()
})

it('provides catalog-unavailable copy in every supported locale', async () => {
  const packs = await Promise.all(locales.map(async ({ code }) => [code, (await messagesFor(code)).storefront] as const))
  for (const [code, storefront] of packs) {
    expect((storefront as Record<string, string>).catalogUnavailable, `${code} catalogUnavailable`).toBeTruthy()
  }
})
