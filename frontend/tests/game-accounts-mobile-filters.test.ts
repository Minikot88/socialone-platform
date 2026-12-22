import { flushPromises, mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { makeI18n } from '../app/i18n'
import GameAccounts from '../app/features/game-accounts/pages/PublishedGameAccounts.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock }))
const globalStyles = readFileSync('app/assets/css/styles.css', 'utf8')
const pageSource = readFileSync('app/features/game-accounts/pages/PublishedGameAccounts.vue', 'utf8')

describe('Game Accounts mobile filter sheet', () => {
  let wrapper: ReturnType<typeof mount> | undefined

  beforeEach(() => {
    apiMock.mockImplementation(async (path: string) => path === 'market/catalog'
      ? { games: [] }
      : { items: [], total: 0, page: 1, page_size: 24, available_currencies: [] })
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      media: '(max-width: 620px)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.unstubAllGlobals()
  })

  it('anchors the mobile dialog to the viewport bottom with safe-area padding and internal scrolling', () => {
    const sheet = globalStyles.match(/@media\s*\(max-width:\s*620px\)\s*\{\s*\.game-accounts-mobile-sheet\s*\{([^}]+)\}/)?.[1]
    expect(sheet).toContain('position: fixed !important')
    expect(sheet).toContain('inset: auto 0 0 !important')
    expect(sheet).toContain('--tw-translate-x: 0 !important')
    expect(sheet).toContain('--tw-translate-y: 0 !important')
    expect(sheet).toContain('height: min(88dvh, 48rem)')
    expect(sheet).toContain('env(safe-area-inset-bottom)')
    expect(sheet).toContain('overflow-y: auto')
  })

  it('keeps the mobile search full-width and the filter action visibly labelled on narrow screens', () => {
    expect(pageSource).toMatch(/@media\s*\(max-width:\s*620px\)[\s\S]*?\.game-accounts-mobile-controls\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*minmax\(0,\s*1fr\);\s*\}/)
    expect(pageSource).toMatch(/@media\s*\(max-width:\s*430px\)[\s\S]*?\.game-accounts-mobile-filter-trigger span\s*\{\s*white-space:\s*normal;/)
    expect(pageSource).not.toMatch(/\.game-accounts-mobile-filter-trigger span\s*\{[^}]*clip-path:\s*inset\(50%\)/)
  })

  it('opens a labelled modal sheet, applies bound filters, and returns focus to its trigger', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: GameAccounts }] })
    await router.push('/th/game-accounts')
    await router.isReady()
    wrapper = mount(GameAccounts, {
      attachTo: document.body,
      global: { plugins: [router, await makeI18n('th')], components: { LocaleLink } },
    })
    await flushPromises()

    expect(wrapper.find('.game-accounts-filter-sidebar').exists()).toBe(false)
    const trigger = wrapper.get('.game-accounts-mobile-filter-trigger')
    expect(trigger.attributes('aria-haspopup')).toBe('dialog')
    expect(trigger.attributes('aria-controls')).toBe('mobile-game-account-filters')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
    expect(dialog).not.toBeNull()
    expect(dialog?.getAttribute('aria-modal')).toBe('true')
    const titleId = dialog?.getAttribute('aria-labelledby')
    expect(titleId).toBeTruthy()
    expect(dialog?.querySelector(`#${titleId}`)?.textContent).toBe('ค้นหาประกาศ')
    expect(dialog?.querySelectorAll('.game-accounts-filters input, .game-accounts-filters select')).toHaveLength(10)
    expect(trigger.attributes('aria-expanded')).toBe('true')

    const search = dialog?.querySelector<HTMLInputElement>('input[type="search"]')
    expect(search).not.toBeNull()
    search!.value = 'Genshin'
    search!.dispatchEvent(new Event('input', { bubbles: true }))
    dialog?.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger.element)
    expect(apiMock).toHaveBeenCalledWith(expect.stringContaining('market/game-accounts/listings?q=Genshin'))
  })
})
