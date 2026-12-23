import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { makeI18n } from '../app/i18n'
import GameAccounts from '../app/features/game-accounts/pages/PublishedGameAccounts.vue'
import GameAccountClassifieds from '../app/features/game-accounts/components/GameAccountClassifieds.vue'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api }))

const endpoint = 'market/game-accounts/listings'
const item = {
  id: 73, game_id: 6, game_code: 'test', game_name: 'Test game', title: 'Test listing',
  description: 'Test description', price_minor: 3456, currency: 'THB',
  level: 40, rank: 'Gold', skin_count: 0, image_url: null, image_alt: null,
  seller_contact_kind: 'line', seller_contact_url: 'https://line.me/R/ti/p/abc',
  published_at: '2026-01-04T12:00:00Z',
}

function pageResult(page: number, items = [item]) {
  return { items, total: 25, page, page_size: 24, available_currencies: ['THB', 'JPY'] }
}

function requests() {
  return api.mock.calls.map(([path]) => path as string).filter(path => path.startsWith(endpoint + '?'))
}

let wrapper: ReturnType<typeof mount> | undefined

async function openMarket(query = '') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:locale/game-accounts', component: GameAccounts }],
  })
  await router.push('/th/game-accounts' + query)
  wrapper = mount(GameAccounts, {
    attachTo: document.body,
    global: { plugins: [router, await makeI18n('th')], components: { LocaleLink } },
  })
  await flushPromises()
  return { view: wrapper, router }
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value() { this.open = true } })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value() { this.open = false } })
  api.mockReset().mockImplementation(async (path: string) => {
    if (path === 'market/catalog') return { games: [
      { id: 6, name: 'Test game', source: 'live' }, { id: 7, name: 'Hidden game', source: 'mock' },
    ] }
    if (path.startsWith(endpoint + '?')) return pageResult(Number(new URLSearchParams(path.split('?')[1]).get('page')))
    if (path === endpoint + '/73') return { listing: item }
    throw new Error('Unexpected API request')
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.unstubAllGlobals()
  delete (HTMLDialogElement.prototype as HTMLDialogElement & { showModal?: unknown }).showModal
  delete (HTMLDialogElement.prototype as HTMLDialogElement & { close?: unknown }).close
})

describe('Game Accounts public interactions', () => {
  it.each(['contact', 'report'] as const)('opens the requested %s workflow from its canonical route', async action => {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/game-accounts', component: GameAccountClassifieds }] })
    await router.push(`/th/game-accounts?listing=sample-rov-01&action=${action}`)
    wrapper = mount(GameAccountClassifieds, { attachTo: document.body, global: { plugins: [router, await makeI18n('th')], components: { LocaleLink } } })
    await flushPromises()
    const form = wrapper.get('.class-workflow-form')
    expect(wrapper.get('.class-workflow-header h1').text()).toContain(action === 'contact' ? 'ติดต่อผู้ลงประกาศ' : 'รายงานประกาศ')
    expect(form.get('textarea').attributes('required')).toBeDefined()
    if (action === 'contact') {
      await form.get('input:not([readonly])').setValue('LINE sample contact')
      await form.get('textarea').setValue('สอบถามรายละเอียดบัญชีตัวอย่าง')
    } else {
      await form.get('select').setValue('misleading')
      await form.get('textarea').setValue('ข้อมูลตัวอย่างไม่ตรงกับรายการ')
    }
    await form.trigger('submit')
    expect(wrapper.get('.class-workflow-status[role="status"]').exists()).toBe(true)
    expect(api).not.toHaveBeenCalledWith(expect.stringMatching(/contact|report/), expect.anything())
    wrapper.unmount()
    wrapper = undefined
  })

  it('submits every numeric bound, keeps zero, paginates applied filters, and clears the form on reset', async () => {
    const { view } = await openMarket()
    const [game, currency] = view.findAll('select')
    const [search, rank] = view.findAll('input[type="search"]')
    expect(game!.text()).not.toContain('Hidden game')
    await game!.setValue('6')
    await search!.setValue(' Gold & blue ')
    await rank!.setValue('Gold')
    const bounds = view.findAll('input[type="number"]')
    for (const [i, value] of ['12.34', '99.99', '0', '60', '0', '100'].entries()) await bounds[i]!.setValue(value)
    expect(currency!.element.validity.valueMissing).toBe(true)
    await currency!.setValue('THB')
    await view.get('form').trigger('submit')
    await flushPromises()
    const expected = {
      page: '1', page_size: '24', q: 'Gold & blue', rank: 'Gold', game_id: '6', currency: 'THB',
      min_price_minor: '1234', max_price_minor: '9999', min_level: '0', max_level: '60',
      min_skin_count: '0', max_skin_count: '100',
    }
    const lastQuery = () => Object.fromEntries(new URLSearchParams(requests().at(-1)?.split('?')[1]))
    expect(lastQuery()).toEqual(expected)
    await search!.setValue('pending change')
    await view.get('nav button:last-child').trigger('click')
    await flushPromises()
    expect(lastQuery()).toEqual({ ...expected, page: '2' })
    expect(view.get('nav').text()).toContain('2 / 2')
    expect(view.get('nav button:last-child').attributes('disabled')).toBeDefined()
    await view.get('.game-accounts-reset').trigger('click')
    await flushPromises()
    expect(lastQuery()).toEqual({ page: '1', page_size: '24' })
    expect(view.findAll('form input, form select').every(field => (field.element as HTMLInputElement).value === '')).toBe(true)
    expect(view.get('nav button:first-child').attributes('disabled')).toBeDefined()
  })

  it('blocks reversed ranges with native validation before an API request and caps search at the API limit', async () => {
    const { view } = await openMarket()
    expect(view.get('input[type="search"]').attributes('maxlength')).toBe('120')
    const fields = view.findAll('input[type="number"]')
    for (const index of [0, 2, 4]) {
      await fields[index]!.setValue('10')
      await fields[index + 1]!.setValue('9')
      expect((fields[index + 1]!.element as HTMLInputElement).validity.rangeUnderflow).toBe(true)
      await fields[index + 1]!.setValue('10')
      expect((fields[index + 1]!.element as HTMLInputElement).validity.valid).toBe(true)
    }
    expect(requests()).toHaveLength(1)
  })

  it('retries the failed page without applying edits and allows previous page navigation', async () => {
    const { view } = await openMarket()
    api.mockResolvedValueOnce({ games: [] }).mockRejectedValueOnce(new Error('private API message'))
    await view.get('nav button:last-child').trigger('click')
    await flushPromises()
    expect(view.get('[role="alert"]').text()).not.toContain('private API message')
    await view.get('input[type="search"]').setValue('draft')
    await view.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(requests().slice(-2)).toEqual([endpoint + '?page=2&page_size=24', endpoint + '?page=2&page_size=24'])
    await view.get('nav button:first-child').trigger('click')
    await flushPromises()
    expect(view.get('nav').text()).toContain('1 / 2')
  })

  it('renders protected external seller CTAs only for the matching allowed channel', async () => {
    const facebook = { ...item, id: 74, seller_contact_kind: 'facebook', seller_contact_url: 'https://www.facebook.com/abc' }
    api.mockResolvedValueOnce({ games: [] }).mockResolvedValueOnce(pageResult(1, [
      item, facebook, { ...item, id: 75, seller_contact_url: facebook.seller_contact_url },
      { ...item, id: 76, seller_contact_url: 'javascript:void(0)' },
    ]))
    const { view } = await openMarket()
    const contacts = view.findAll('article a[target="_blank"]')
    expect(contacts.map(link => link.attributes('href'))).toEqual([item.seller_contact_url, facebook.seller_contact_url])
    expect(contacts.every(link => link.attributes('rel') === 'noopener noreferrer')).toBe(true)
    expect(contacts[0]!.text()).toContain('LINE')
    expect(contacts[1]!.text()).toContain('Facebook')
    expect(view.findAll('article')[2]!.text()).toContain('ช่องทางติดต่อไม่พร้อมใช้งาน')
    expect(view.findAll('article a').every(link => !/cart|checkout|wallet|payment/i.test(link.attributes('href')!))).toBe(true)
  })

  it('opens a shareable listing URL, refreshes its public details and closes without losing filters', async () => {
    const { view, router } = await openMarket()
    await view.get('input[type="search"]').setValue('working draft')
    const link = view.get('article a[href*="listing=73"]')
    expect(link.text()).toContain('ดูรายละเอียด')
    api.mockResolvedValueOnce({ listing: { ...item, description: 'Refreshed description' } })
    await link.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query.listing).toBe('73')
    expect(api).toHaveBeenCalledWith(endpoint + '/73')
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.textContent).toContain('Refreshed description')
    expect(dialog?.textContent).toContain('#73')
    expect(dialog?.querySelector('time')?.dateTime).toBe(item.published_at)
    expect(dialog?.querySelector('a')?.getAttribute('href')).toBe(item.seller_contact_url)
    dialog?.querySelector('button')?.click()
    await flushPromises()
    expect(router.currentRoute.value.query.listing).toBeUndefined()
    expect((view.get('input[type="search"]').element as HTMLInputElement).value).toBe('working draft')
    expect(requests()).toHaveLength(1)
  })

  it('handles unavailable shared listings without leaking a stale seller link or backend errors', async () => {
    const { router } = await openMarket('?listing=73')
    expect(document.querySelector('[role="dialog"] a')).not.toBeNull()
    await router.push('?listing=74')
    await flushPromises()
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.querySelector('[role="alert"]')).not.toBeNull()
    expect(dialog?.textContent).not.toContain('Unexpected API request')
    expect(dialog?.querySelector('a')).toBeNull()
    await router.push('?listing=7%2F8')
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(api).not.toHaveBeenCalledWith(endpoint + '/7/8')
  })
})
