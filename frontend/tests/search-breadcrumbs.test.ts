import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import SearchBreadcrumbs from '../app/components/SearchBreadcrumbs.vue'

const routePath = vi.hoisted(() => ({ value: '/th/history/social/812' }))
const navigableRoutes = new Set(['/th/', '/th/history', '/th/admin', '/th/admin/affiliate', '/th/offers/gear'])

vi.mock('vue-router', () => ({
  useRoute: () => ({ path: routePath.value, params: { locale: 'th' } }),
  useRouter: () => ({ resolve: (path: string) => ({ matched: navigableRoutes.has(path) ? [{ path }] : [{ path: '/:pathMatch(.*)*' }] }) }),
}))
vi.mock('vue-i18n', () => ({ useI18n: () => ({
  t: (key: string) => ({
    'customer.wallet': 'กระเป๋าเครดิต',
    'ui.notifications': 'การแจ้งเตือน',
    'ui.admin': 'จัดการระบบ',
  }[key] ?? key),
  te: (key: string) => ['customer.wallet', 'ui.notifications', 'ui.admin'].includes(key),
}) }))
vi.mock('../app/public-data', () => ({ usePublicData: () => ref(undefined) }))

function render(path: string) {
  routePath.value = path
  return mount(SearchBreadcrumbs, {
    global: {
      stubs: {
        LocaleLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
      },
    },
  })
}

afterEach(() => vi.restoreAllMocks())

it.each(['social', 'game', 'shop'])('does not link to the invalid history intermediate for %s orders', kind => {
  const wrapper = render(`/th/history/${kind}/812`)
  const links = wrapper.findAll('a').map(link => link.attributes('href'))
  expect(links).toContain('/history')
  expect(links).not.toContain(`/history/${kind}`)
  expect(wrapper.text()).toContain(kind)
  wrapper.unmount()
})

it('does not link to invalid path prefixes for nested admin and offer pages', () => {
  const admin = render('/th/admin/affiliate')
  expect(admin.findAll('a').map(link => link.attributes('href'))).toContain('/admin')
  admin.unmount()

  const offer = render('/th/offers/gear')
  expect(offer.findAll('a').map(link => link.attributes('href'))).not.toContain('/offers')
  offer.unmount()
})

it.each([
  ['/th/wallet', 'กระเป๋าเครดิต', 'wallet'],
  ['/th/notifications', 'การแจ้งเตือน', 'notifications'],
  ['/th/admin', 'จัดการระบบ', 'admin'],
])('uses the localized label for route %s', (path, label, rawSegment) => {
  const wrapper = render(path)
  expect(wrapper.text()).toContain(label)
  expect(wrapper.text()).not.toContain(rawSegment)
  wrapper.unmount()
})
