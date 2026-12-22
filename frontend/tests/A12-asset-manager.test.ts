import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, expect, it, vi } from 'vitest'
import AssetManager from '../app/features/admin/components/AssetManager.vue'
import { api } from '../app/adapters/http/api'

const mocks = vi.hoisted(() => ({ api: vi.fn(), uploadAsset: vi.fn(), success: vi.fn() }))
vi.mock('../app/adapters/http/api', () => ({ api: mocks.api, uploadAsset: mocks.uploadAsset }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf', permissions: [] } }) }))
vi.mock('vue-sonner', () => ({ toast: { success: mocks.success } }))

const apiMock = vi.mocked(api)
function mountManager() {
  return mount(AssetManager, { global: { stubs: { LocaleLink: true }, config: { globalProperties: { $t: (key: string) => key } } } })
}

beforeEach(() => { apiMock.mockReset(); mocks.uploadAsset.mockReset(); mocks.success.mockReset() })

it('clears a failed load message after a successful refresh', async () => {
  apiMock.mockRejectedValueOnce(new Error('temporary load failure')).mockResolvedValueOnce({ assets: [] })
  const page = mountManager()
  await flushPromises()
  expect(page.get('[role="alert"]').text()).toBe('temporary load failure')
  await page.get('.asset-actions button').trigger('click')
  await flushPromises()
  expect(page.find('[role="alert"]').exists()).toBe(false)
  page.unmount()
})

it('ignores repeated form submission while the save request is pending', async () => {
  let resolvePost!: (value: { id: number }) => void
  apiMock.mockImplementation((path: string) => {
    if (path === 'market/staff/assets?asset_id=0') return Promise.resolve({ assets: [] })
    return new Promise(resolve => { resolvePost = resolve })
  })
  const page = mountManager()
  await flushPromises()
  const form = page.get('form')
  await form.trigger('submit')
  await form.trigger('submit')
  expect(apiMock.mock.calls.filter(([path]) => path === 'market/staff/assets')).toHaveLength(1)
  resolvePost({ id: 7 })
  await flushPromises()
  page.unmount()
})

it('reports save success when the post-save listing reload fails', async () => {
  apiMock.mockResolvedValueOnce({ assets: [] }).mockResolvedValueOnce({ id: 9 }).mockRejectedValueOnce(new Error('reload failed'))
  const page = mountManager()
  await flushPromises()
  await page.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.success).toHaveBeenCalledOnce()
  expect(page.get('[role="alert"]').text()).toBe('reload failed')
  page.unmount()
})

it('shows actual art count and per-asset quality issues from the provenance report', async () => {
  apiMock.mockResolvedValue({assets:[{id:1,entity:'game',reference:'1',role:'cover',url:'https://cdn.24term.in.th/a.webp',alt:'Game cover',source_url:'https://publisher.com/game',license_note:'Reviewed use',status:'approved',owner_name:'Publisher',rights_url:'https://publisher.com/rights',usage_scope:'commercial',provenance:'official',rights_checked_at:null,rights_expires_at:null,http_status:200,media_type:'image/webp',health_checked_at:null,target_name:'Verified Game',quality:{is_genuine_art:false,issues:['rights_not_checked','rights_evidence_url_missing']}}],verified_art_count:0})
  const page=mountManager()
  await flushPromises()
  expect(page.text()).toContain('0 verified art')
  await page.get('.asset-list button').trigger('click')
  expect(page.get('.asset-quality').attributes('data-genuine-art')).toBe('false')
  expect(page.get('.asset-quality').text()).toContain('rights_not_checked')
  page.unmount()
})

it('uploads selected bytes with entity metadata, reports success, and shows the admin preview', async () => {
  apiMock.mockResolvedValueOnce({ assets: [] }).mockResolvedValueOnce({ assets: [{
    id: 11, entity: 'game', reference: '42', role: 'cover', url: '/api/v1/media/0123456789abcdef0123456789abcdef.png',
    alt: 'Owner supplied cover', source_url: 'https://publisher.example/game', license_note: 'Owner supplied image pending rights review',
    status: 'pending', owner_name: '', rights_url: '', usage_scope: 'unverified', provenance: 'owner',
    rights_checked_at: null, rights_expires_at: null, http_status: null, media_type: 'image/png', health_checked_at: null,
  }] })
  mocks.uploadAsset.mockResolvedValue({ id: 11, url: '/api/v1/media/0123456789abcdef0123456789abcdef.png', status: 'pending' })
  const page = mountManager()
  await flushPromises()
  const chooser = page.get('input[type="file"]')
  Object.defineProperty(chooser.element, 'files', { value: [new File(['png'], 'cover.png', { type: 'image/png' })] })
  await chooser.trigger('change')
  await page.get('input[required][maxlength="80"]').setValue('42')
  await page.findAll('input[type="url"][required]')[1].setValue('https://publisher.example/game')
  await page.get('input[required][minlength="3"]').setValue('Owner supplied cover')
  await page.get('textarea').setValue('Owner supplied image pending rights review')
  await page.findAll('button[type="button"]').find(button => button.text() === 'assetManager.019')!.trigger('click')
  await flushPromises()
  expect(mocks.uploadAsset).toHaveBeenCalledOnce()
  expect(mocks.uploadAsset.mock.calls[0][1]).toMatchObject({ entity: 'game', reference: '42', role: 'cover' })
  expect(page.text()).toContain('assetManager.021')
  expect(page.find('img[src="/api/v1/market/staff/assets/0123456789abcdef0123456789abcdef.png/preview"]').exists()).toBe(true)
  page.unmount()
})
