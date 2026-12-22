import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import CanonicalSystemState from '../app/features/system/pages/CanonicalSystemState.vue'

async function mountState(state: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/th/state', component: CanonicalSystemState, meta: { canonicalState: state } },
      { path: '/', component: { template: '<main>storefront</main>' } },
      { path: '/login', component: { template: '<main>login</main>' } },
      { path: '/support', component: { template: '<main>support</main>' } },
    ],
  })
  await router.push('/th/state')
  const wrapper = mount(CanonicalSystemState, {
    global: { plugins: [router, await makeI18n('th')], components: { LocaleLink } },
  })
  return { router, wrapper }
}

it('renders a truthful empty state with a storefront return action', async () => {
  const { router, wrapper } = await mountState('empty')
  expect(wrapper.get('h1').text()).toBe('ยังไม่มีข้อมูล')
  await wrapper.get('.system-state__actions a').trigger('click')
  await router.isReady()
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/th/')
  wrapper.unmount()
})

it('renders an error state with retry and support navigation', async () => {
  const { wrapper } = await mountState('error')
  expect(wrapper.get('[data-state="error"]').exists()).toBe(true)
  expect(wrapper.get('button').text()).toBe('ลองอีกครั้ง')
  expect(wrapper.get('.system-state__actions a').attributes('href')).toBe('/th/support')
  wrapper.unmount()
})

it('renders an offline state with recovery and support actions', async () => {
  const { wrapper } = await mountState('offline')
  expect(wrapper.get('h1').text()).toBe('ไม่มีการเชื่อมต่ออินเทอร์เน็ต')
  expect(wrapper.findAll('.system-state__actions > *')).toHaveLength(2)
  wrapper.unmount()
})

it('sends a denied visitor to login', async () => {
  const { router, wrapper } = await mountState('denied')
  expect(wrapper.get('h1').text()).toBe('ไม่มีสิทธิ์เข้าถึง')
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/th/login')
  wrapper.unmount()
})
