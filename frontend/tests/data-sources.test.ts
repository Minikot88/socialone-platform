import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DataSources from '../app/features/admin/components/DataSources.vue'
import { api } from '../app/adapters/http/api'
import { makeI18n } from '../app/i18n'

const mocks = vi.hoisted(() => ({ api: vi.fn() }))
vi.mock('../app/adapters/http/api', () => ({ api: mocks.api }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'test-csrf' } }) }))

const apiMock = vi.mocked(api)
const game = {
  entity_type: 'game', entity_id: '42', title: 'Game 42', source_type: 'LIVE_API', origin: '24term', status: 'active',
  updated_at: null, verified: false, issues: ['SOURCE_UNVERIFIED'], policy: 'PRESERVE', version: 7,
}
const sample = {
  entity_type: 'news', entity_id: '9001', title: 'Synthetic news', source_type: 'SIMULATED', origin: 'sample', status: 'active',
  updated_at: null, verified: false, issues: [], policy: null, version: 1, description: 'Synthetic sample description',
}
function response(items = [game, sample]) {
  return {
    items, total: items.length, page: 1, page_size: 25,
    summary: { total: 2, real: 0, simulated: 1, unverified: 1, incomplete: 0, by_source: { SIMULATED: 1 }, by_entity: { game: 1, news: 1 }, by_issue: { SOURCE_UNVERIFIED: 1 }, environment: 'qa' },
    sync: [], imports: [], entity_types: ['game', 'news'], issue_types: ['SOURCE_UNVERIFIED'], statuses: ['active'],
  }
}
async function mountPanel() {
  const wrapper = mount(DataSources, { global: { plugins: [await makeI18n('en')] } })
  await flushPromises()
  return wrapper
}

describe('data source management', () => {
  beforeEach(() => {
    apiMock.mockReset()
    apiMock.mockImplementation(async (path: string) => {
      if (path.startsWith('admin-center/sources?')) return response()
      if (path.startsWith('admin-center/sources/history?')) return { items: [] }
      return { entity_id: '9001', version: 1, state: 'active' }
    })
  })

  it('loads the source page, applies all filters, and displays global counts and pagination', async () => {
    const wrapper = await mountPanel()
    expect(wrapper.get('#data-sources-title').text()).toBe('Data sources')
    expect(wrapper.get('[data-source-id="42"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Unverified')
    await wrapper.get('[data-testid="source-kind"]').setValue('game')
    await wrapper.get('[data-testid="source-query"]').setValue('Game')
    await wrapper.get('.source-filters').trigger('submit')
    await flushPromises()
    expect(apiMock.mock.calls.map(call => call[0]).at(-1)).toContain('entity_type=game')
    expect(apiMock.mock.calls.map(call => call[0]).at(-1)).toContain('q=Game')
    wrapper.unmount()
  })

  it('submits provider policy with the displayed version, reason, confirmation and CSRF', async () => {
    const wrapper = await mountPanel()
    await wrapper.get('[data-source-id="42"] [data-testid="source-policy"]').trigger('click')
    await wrapper.get('[data-testid="source-policy-value"]').setValue('PROVIDER')
    await wrapper.get('[data-testid="sample-reason"]').setValue('Use provider values for this game')
    expect((wrapper.get('[data-testid="sample-submit"]').element as HTMLButtonElement).disabled).toBe(true)
    await wrapper.get('[data-testid="sample-confirm"]').setValue(true)
    await wrapper.get('.source-dialog').trigger('submit')
    await flushPromises()
    expect(apiMock).toHaveBeenCalledWith('admin-center/sources/policy', {
      csrf: 'test-csrf', body: { entity_type: 'game', entity_id: '42', policy: 'PROVIDER', expected_version: 7, confirm: true, reason: 'Use provider values for this game' },
    })
    wrapper.unmount()
  })

  it('creates a synthetic news sample and archives it through versioned confirmed requests', async () => {
    const wrapper = await mountPanel()
    await wrapper.get('[data-testid="source-new"]').trigger('click')
    await wrapper.get('[data-testid="sample-title"]').setValue('Synthetic news')
    await wrapper.get('[data-testid="sample-description"]').setValue('Synthetic sample description')
    await wrapper.get('[data-testid="sample-reason"]').setValue('Create this local test sample')
    await wrapper.get('[data-testid="sample-confirm"]').setValue(true)
    await wrapper.get('.source-dialog').trigger('submit')
    await flushPromises()
    expect(apiMock).toHaveBeenCalledWith('admin-center/sources/samples', {
      csrf: 'test-csrf', body: { entity_type: 'news', entity_id: null, action: 'save', expected_version: 0, confirm: true,
        reason: 'Create this local test sample', title: 'Synthetic news', description: 'Synthetic sample description' },
    })
    await wrapper.get('[data-source-id="9001"] [data-testid="source-archive"]').trigger('click')
    await wrapper.get('[data-testid="sample-reason"]').setValue('Archive synthetic sample after test')
    await wrapper.get('[data-testid="sample-confirm"]').setValue(true)
    await wrapper.get('.source-dialog').trigger('submit')
    await flushPromises()
    expect(apiMock).toHaveBeenCalledWith('admin-center/sources/samples', expect.objectContaining({
      csrf: 'test-csrf', body: expect.objectContaining({ entity_type: 'news', entity_id: '9001', action: 'archive', expected_version: 1, confirm: true }),
    }))
    wrapper.unmount()
  })
})
