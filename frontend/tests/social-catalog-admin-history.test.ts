import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SocialCatalogAdmin from '../app/features/admin/components/SocialCatalogAdmin.vue'
import { makeI18n } from '../app/i18n'
import { api } from '../app/adapters/http/api'

vi.mock('../app/adapters/http/api', async importOriginal => ({
  ...await importOriginal<typeof import('../app/adapters/http/api')>(),
  api: vi.fn(),
}))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { permissions: ['publish', 'catalog'] } }) }))

const catalogPath = 'market/staff/social-catalog'
const service = {
  external_id: '123', source_name: 'Video editing', source_category: 'YouTube - Editing',
  suggested_platform: 'YouTube', available: true, state: 'Draft', restriction: null,
  compliance: 'Unreviewed', fields: { rate: '1.1234', currency: 'THB', rate_unit: '1000' },
  price: null, rate_unit: null, history: [],
}
const firstImport = '2026-12-12T00:00:00Z'
const costChange = '2026-12-13T00:00:00Z'
const apiMock = vi.mocked(api)

async function mountCatalog(detail: typeof service & { source_price_history?: unknown[] }) {
  apiMock.mockImplementation(async path => {
    if (path === catalogPath) return { services: [service] }
    if (path === `${catalogPath}/123`) return detail
    throw new Error(`Unexpected API call: ${path}`)
  })
  const wrapper = mount(SocialCatalogAdmin, {
    props: { providerAccess: false, readEnabled: false, serviceId: '123' },
    global: { plugins: [await makeI18n('en')] },
  })
  await flushPromises()
  return wrapper
}

describe('24Social provider price history in the staff reviewer', () => {
  beforeEach(() => { apiMock.mockReset() })

  it('shows exact historical provider rates and units alongside the separate retail history', async () => {
    const wrapper = await mountCatalog({ ...service, source_price_history: [
      { sync_id: 2, created: costChange, change: {
        previous: { rate: '1.0123', unit: 'per item' },
        current: { rate: '1.1234', currency: 'THB', rate_unit: '1000', unit: 'per item' },
      } },
      { sync_id: 1, created: firstImport, change: { previous: null, current: { rate: '1.0123', unit: 'per item' } } },
    ] })
    try {
      expect(wrapper.text()).toContain('Provider price history')
      expect(wrapper.text()).toContain('Retail price history')
      const rows = wrapper.findAll('.social-source-price-history li')
      expect(rows).toHaveLength(2)
      expect(rows.map(row => row.get('time').attributes('datetime'))).toEqual([costChange, firstImport])
      expect(rows[0].findAll('bdi').map(value => value.text())).toEqual(['1.0123 / per item', '1.1234 THB / 1000'])
      expect(rows[1].findAll('bdi').map(value => value.text())).toEqual(['1.0123 / per item'])
      expect(apiMock.mock.calls.every(([, options]) => !options)).toBe(true)
    } finally { wrapper.unmount() }
  })

  it.each([undefined, []])('renders an empty history when the detail history is %s', async history => {
    const wrapper = await mountCatalog({ ...service, source_price_history: history })
    try {
      expect(wrapper.text()).toContain('Provider price history')
      expect(wrapper.text().match(/No price history yet/g)).toHaveLength(2)
      expect(wrapper.find('.social-source-price-history').exists()).toBe(false)
    } finally { wrapper.unmount() }
  })

  it('records a reasoned rejection as its own review decision', async () => {
    const detail = { ...service, version: 'a'.repeat(64), history: [], is_fixture: false }
    apiMock.mockImplementation(async (path, options) => {
      if (path === catalogPath) return { services: [service], summary: {
        imported: 1, available: 1, screened: 0, reviewed: 0, eligible: 0, restricted: 0, held: 1,
        pending: 1, approved: 0, published: 0, rejected: 0, rejection_enabled: true, states: { Draft: 1 },
      } }
      if (path === `${catalogPath}/123`) return detail
      if (path === `${catalogPath}/123/status`) {
        expect(options?.body).toMatchObject({ action: 'reject', note: 'Terms and pricing could not be verified.' })
        return { ...detail, state: 'Rejected', review_note: 'Terms and pricing could not be verified.' }
      }
      throw new Error(`Unexpected API call: ${path}`)
    })
    const wrapper = mount(SocialCatalogAdmin, {
      props: { providerAccess: false, readEnabled: false, serviceId: '123' },
      global: { plugins: [await makeI18n('en')] },
    })
    await flushPromises()
    try {
      expect(wrapper.text()).toContain('Pending review')
      expect(wrapper.text()).toContain('Rejected')
      const notes = wrapper.findAll('textarea')
      await notes.at(1)?.setValue('Terms and pricing could not be verified.')
      const reject = wrapper.findAll('button').find(button => button.text().includes('Reject service'))
      expect(reject).toBeDefined()
      await reject?.trigger('click')
      await flushPromises()
      expect(apiMock.mock.calls.some(([path]) => path === `${catalogPath}/123/status`)).toBe(true)
    } finally { wrapper.unmount() }
  })
})
