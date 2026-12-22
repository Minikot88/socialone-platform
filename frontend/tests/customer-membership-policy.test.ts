import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import CustomerAccount from '../app/features/customer/pages/CustomerAccount.vue'
import { locales, makeI18n, messagesFor } from '../app/i18n'
import { useSession } from '../app/stores/session'
import type { User } from '../app/adapters/http/api'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(), api: apiMock,
}))

const benefits = {
  membership: { label: 'Standard', discount: 0 }, checkin_days: 3, checked_in_today: false,
  referrals: 0, referral_code: 'SAFE-EXAMPLE', activity_points: 3,
  points_policy: 'policy is returned by the API', coupons: [],
}

it('shows the non-cash and non-redeemable points notice in the membership UI', async () => {
  apiMock.mockResolvedValue(benefits)
  const pinia = createPinia()
  setActivePinia(pinia)
  useSession().account = { id: 7, role: 'customer', csrf: 'test-csrf', permissions: [] } as User
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:locale/:rest(.*)*', component: CustomerAccount, props: { page: 'membership' } },
  ] })
  await router.push('/en/membership')
  const wrapper = mount(CustomerAccount, { props: { page: 'membership' }, global: {
    plugins: [router, pinia, await makeI18n('en')], components: { LocaleLink },
  } })
  await flushPromises()
  expect(apiMock).toHaveBeenCalledWith('market/account/benefits')
  expect(wrapper.text()).toContain('Activity points are informational only.')
  expect(wrapper.text()).toContain('cannot currently be redeemed for credit.')
  wrapper.unmount()
})

it('provides a points-policy translation in all supported customer locales', async () => {
  expect(locales).toHaveLength(14)
  const packs = await Promise.all(locales.map(async ({ code }) => [code, (await messagesFor(code)).customer] as const))
  for (const [code, customer] of packs) {
    expect((customer as Record<string, string>).pointsPolicy, `${code}.pointsPolicy`).toBeTruthy()
  }
})
