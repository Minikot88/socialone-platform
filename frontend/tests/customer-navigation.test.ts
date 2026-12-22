import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia } from 'pinia'
import CustomerNavigation from '../app/features/customer/components/CustomerNavigation.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'

describe('customer navigation', () => {
  let router: ReturnType<typeof createRouter>

  beforeEach(async () => {
    router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:locale/:pathMatch(.*)*', component: { template: '<div />' } }],
    })
    await router.push('/th/history/orders/41')
    await router.isReady()
  })

  it('marks order history active on a nested order-history route', async () => {
    const pinia = createPinia()
    const wrapper = mount(CustomerNavigation, {
      global: {
        plugins: [router, pinia, await makeI18n('th')],
        components: { LocaleLink },
      },
    })

    expect(wrapper.get('a[href="/th/history"]').attributes('aria-current')).toBe('page')
    wrapper.unmount()
  })
})
