import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import App from '../app/components/layout/StorefrontShell.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, money: () => '123 THB', observeUnauthorized: vi.fn() }))

const dummyPage = defineComponent({ template: '<h1>Test page</h1>' })
const customer = { id: 5, name: 'Test customer', role: 'customer', balance: 12300, csrf: 'synthetic-only' }

async function renderShell(user: typeof customer | null, path: string) {
  apiMock.mockReset()
  apiMock.mockImplementation(async (endpoint: string) => {
    if (endpoint === 'me') return { user }
    if (endpoint === 'market/notifications/unread') return { unread: 2 }
    return {}
  })
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:locale/:pathMatch(.*)*', component: dummyPage }],
  })
  await router.push(path)
  const page = mount(App, {
    attachTo: document.body,
    global: {
      plugins: [createPinia(), router, await makeI18n('en')],
      components: { LocaleLink },
      stubs: { LanguageSwitcher: true, CustomerNavigation: true, SearchBreadcrumbs: true, Toaster: true },
    },
  })
  await flushPromises()
  return { page, router }
}

describe('SocialOne storefront navigation', () => {
  it('links the guest cart and searches within the active locale', async () => {
    const { page, router } = await renderShell(null, '/en/shop')
    try {
      expect(page.get('header a[href="/en/cart"]').attributes('aria-label')).toBe('Cart')
      expect(page.find('header a[href="/en/wallet"]').exists()).toBe(false)
      await page.get('#header-search-input').setValue('Valorant')
      await page.get('form.header-search').trigger('submit')
      await flushPromises()
      expect(router.currentRoute.value.fullPath).toBe('/en/?q=Valorant')
    } finally { page.unmount() }
  })

  it('keeps home search usable without duplicating the five-market cards in its menu', async () => {
    const { page } = await renderShell(null, '/en/')
    try {
      const toggle = page.get('.mobile-menu-toggle')
      expect(toggle.attributes('aria-label')).toContain('Search')
      await toggle.trigger('click')
      const panel = page.get('#site-navigation')
      expect(panel.findAll('nav a')).toHaveLength(0)
      expect(page.get('.mobile-market-dock').findAll('a.market-nav-card')).toHaveLength(5)
      expect(page.findAll('form.header-search')).toHaveLength(1)
      expect(document.activeElement).toBe(page.get('#header-search-input').element)
      await page.get('#header-search-input').trigger('keydown', { key: 'Escape' })
      expect(toggle.attributes('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(toggle.element)
      await toggle.trigger('click')
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      expect(page.get('header .wordmark').attributes('aria-label')).toBe('SocialOne')
      expect(page.get('header .wordmark img').attributes('src')).toBeTruthy()
      await flushPromises()
      expect(toggle.attributes('aria-expanded')).toBe('false')
    } finally { page.unmount() }
  })

  it('retains protected customer links and focus, and signs out to the same locale', async () => {
    const { page, router } = await renderShell(customer, '/en/dashboard')
    try {
      expect(page.get('header a[href="/en/wallet"]').attributes('aria-label')).toContain('123 THB')
      expect(page.get('header a[href="/en/notifications"]').text()).toContain('2')
      const menu = page.get<HTMLDetailsElement>('details.header-account')
      menu.element.open = true
      expect(menu.get('a[href="/en/wallet"]').text()).toContain('123 THB')
      expect(menu.get('a[href="/en/history"]').exists()).toBe(true)
      expect(menu.find('a[href="/legacy/"]').exists()).toBe(false)
      await menu.get('a[href="/en/history"]').trigger('keydown', { key: 'Escape' })
      expect(menu.element.open).toBe(false)
      expect(document.activeElement).toBe(menu.get('summary').element)
      menu.element.open = true
      await menu.get('button').trigger('click')
      await flushPromises()
      expect(apiMock).toHaveBeenCalledWith('logout', { body: {}, csrf: 'synthetic-only' })
      expect(router.currentRoute.value.fullPath).toBe('/en/')
    } finally { page.unmount() }
  })
})
