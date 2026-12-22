import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProviderCatalog from '../app/features/admin/components/ProviderCatalog.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), money: (amount: number) => String(amount / 100) }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf', permissions: ['catalog'] } }) }))

const mockApi = vi.mocked(api)
const packages = Array.from({ length: 250 }, (_, index) => ({
  id: index + 1, game_name: `Game ${index + 1}`, name: `Package ${index + 1}`, source: 'fixture',
  cost: '10.00', retail: 1200, promotion: null, published: 0,
}))

async function mountCatalog() {
  return mount(ProviderCatalog, {
    props: { providerAccess: false, catalogAccess: true },
    global: { plugins: [await makeI18n('th')], stubs: { SocialCatalogAdmin: true } },
  })
}

describe('ProviderCatalog package pagination', () => {
  beforeEach(() => {
    mockApi.mockReset()
    mockApi.mockResolvedValue({ packages })
  })

  it('lets a catalog-only operator retry a failed read without sending a mutation', async () => {
    mockApi.mockRejectedValueOnce(new Error('catalog unavailable'))
    const page = await mountCatalog()
    await flushPromises()
    expect(page.get('[role=alert]').text()).toContain('catalog unavailable')
    await page.get('[data-test=retry-catalog]').trigger('click')
    await flushPromises()
    expect(page.find('[role=alert]').exists()).toBe(false)
    expect(page.findAll('details > div > button')).toHaveLength(100)
    expect(mockApi.mock.calls).toEqual([['admin/game-catalog'], ['admin/game-catalog']])
    page.unmount()
  })

  it('pages through package rows beyond 100 and keeps pagination accessible', async () => {
    const page = await mountCatalog()
    await flushPromises()

    const pagination = page.get('details nav')
    expect(pagination.attributes('aria-label')).toBe('ราคาขายแพ็กเกจเกม')
    expect(page.findAll('details > div.button-row:first-of-type > button')).toHaveLength(100)
    expect(pagination.text()).toContain('1 / 3')
    expect(pagination.findAll('button')[0].attributes('aria-label')).toBe('ก่อนหน้า')
    expect(pagination.findAll('button')[0].attributes('disabled')).toBeDefined()
    await pagination.findAll('button')[1].trigger('click')
    await flushPromises()
    expect(page.findAll('details > div.button-row:first-of-type > button')).toHaveLength(100)
    expect(page.findAll('details > div.button-row:first-of-type > button')[0].text()).toContain('Game 101')
    await pagination.findAll('button')[1].trigger('click')
    await flushPromises()
    expect(page.findAll('details > div.button-row:first-of-type > button')).toHaveLength(50)
    expect(page.findAll('details > div.button-row:first-of-type > button').at(-1)?.text()).toContain('Game 250')
    page.unmount()
  })

  it('resets to the first page when search narrows results and when search clears', async () => {
    const page = await mountCatalog()
    await flushPromises()
    const pagination = page.get('details nav')
    await pagination.findAll('button')[1].trigger('click')
    await pagination.findAll('button')[1].trigger('click')
    expect(pagination.text()).toContain('3 / 3')

    const search = page.get('input[type="search"]')
    await search.setValue('Game 101')
    await flushPromises()
    expect(page.findAll('details > div.button-row:first-of-type > button').map(button => button.text())).toEqual([
      expect.stringContaining('Game 101'),
    ])
    expect(page.find('details nav').exists()).toBe(false)

    await search.setValue('')
    await flushPromises()
    expect(page.get('details nav').text()).toContain('1 / 3')
    expect(page.findAll('details > div.button-row:first-of-type > button')[0].text()).toContain('Game 1')
    page.unmount()
  })

  it('keeps the catalog available when the provider status request fails', async () => {
    mockApi.mockImplementation(async path => {
      if (path === 'market/staff/social-provider') throw new Error('provider unavailable')
      return { packages }
    })
    const page = mount(ProviderCatalog, {
      props: { providerAccess: true, catalogAccess: true },
      global: { plugins: [await makeI18n('th')], stubs: { SocialCatalogAdmin: true } },
    })
    await flushPromises()

    expect(page.find('[role="alert"]').text()).toBe('provider unavailable')
    expect(page.findAll('details > div.button-row:first-of-type > button')).toHaveLength(100)
    expect(mockApi).toHaveBeenCalledWith('admin/game-catalog')
    page.unmount()
  })
})
