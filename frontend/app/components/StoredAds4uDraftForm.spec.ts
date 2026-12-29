import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { useNuxtApp } from '#app'
import { flushPromises } from '@vue/test-utils'
import { ApiRequestError } from '@socialone/api-client'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import StoredAds4uDraftForm from './StoredAds4uDraftForm.vue'
import StoredSocialMappingReview from './StoredSocialMappingReview.vue'
import ProviderProducts from '../pages/admin/provider-products.vue'

const api = vi.hoisted(() => ({ getJson: vi.fn(), postJson: vi.fn(), patchJson: vi.fn() }))
mockNuxtImport('useRoute', () => () => ({ path: '/admin/provider-products', query: { provider: 'ads4u' }, params: {} }))
const id = '123e4567-e89b-42d3-a456-426614174000'
const choice = { id, code: 'fixture', name: 'Fixture' }
const options = { market: { ...choice, active: false }, brands: [choice], units: [choice], brand_count: 1, unit_count: 1, page_size: 50 }
let original: { getJson: unknown; postJson: unknown; patchJson: unknown } | undefined

beforeEach(() => {
  vi.resetAllMocks()
  const client = useNuxtApp().$api
  original ??= { getJson: client.getJson, postJson: client.postJson, patchJson: client.patchJson }
  Object.assign(client, api)
  api.getJson.mockResolvedValue(options)
  api.postJson.mockResolvedValue({ product_id: id, variant_id: id, mapping_id: id, status: 'draft' })
})
afterAll(() => { if (original) Object.assign(useNuxtApp().$api, original) })

async function fillForm(sources?: { id: string; fingerprint: string }[]) {
  const wrapper = await mountSuspended(StoredAds4uDraftForm, { props: { providerProductId: id, sourceFingerprint: 'a'.repeat(64), sources } })
  await wrapper.get('button').trigger('click')
  await flushPromises()
  const selects = wrapper.findAll('select')
  await selects[0]!.setValue(id)
  await selects[1]!.setValue(id)
  await wrapper.get('input[maxlength="80"]').setValue('views')
  const numbers = wrapper.findAll('input[type="number"]')
  await numbers[0]!.setValue(1)
  await numbers[1]!.setValue(1000)
  return wrapper
}

describe('stored ADS4U draft form', () => {
  it('submits only explicitly selected sources and validates every batch receipt', async () => {
    const second = '223e4567-e89b-42d3-a456-426614174000'
    const sources = [{ id, fingerprint: 'a'.repeat(64) }, { id: second, fingerprint: 'b'.repeat(64) }]
    api.postJson.mockResolvedValue({ items: sources.map(source => ({
      provider_product_id: source.id, product_id: id, variant_id: id, mapping_id: id, status: 'draft',
    })) })
    const wrapper = await fillForm(sources)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(api.postJson).toHaveBeenCalledExactlyOnceWith('v1/social/admin/services/from-stored-ads4u-batch', {
      items: sources.map(source => ({ provider_product_id: source.id, source_fingerprint: source.fingerprint,
        market_id: id, platform_brand_id: id, unit_id: id, service_kind: 'views', quantity_step: 1, price_basis_quantity: 1000 })),
    })
    expect(wrapper.find('form').exists()).toBe(false)
    wrapper.unmount()
  })
  it('submits explicit internal choices and links the draft receipt', async () => {
    const wrapper = await fillForm()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(api.postJson).toHaveBeenCalledExactlyOnceWith('v1/social/admin/services/from-stored-ads4u', {
      provider_product_id: id, source_fingerprint: 'a'.repeat(64), market_id: id, platform_brand_id: id, unit_id: id,
      service_kind: 'views', quantity_step: 1, price_basis_quantity: 1000,
    })
    expect(wrapper.find('form').exists()).toBe(false)
    wrapper.unmount()
  })
  it('locks on an uncertain write and offers a read-only refresh', async () => {
    api.postJson.mockRejectedValue(new Error('network'))
    const wrapper = await fillForm()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(false)
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(api.postJson).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
  it('clears protected choices after write denial', async () => {
    api.postJson.mockRejectedValue(new ApiRequestError(403, 'Denied'))
    const wrapper = await fillForm()
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    expect(wrapper.emitted('denied')).toEqual([[403]])
    wrapper.unmount()
  })
  it('propagates option read denial to the preview owner', async () => {
    api.getJson.mockRejectedValue(new ApiRequestError(401, 'Denied'))
    const wrapper = await mountSuspended(StoredAds4uDraftForm, { props: { providerProductId: id, sourceFingerprint: 'a'.repeat(64) } })
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('denied')).toEqual([[401]])
    wrapper.unmount()
  })
})

describe('stored social mapping review', () => {
  it('requires explicit compatible inputs and does not activate the mapping', async () => {
    api.patchJson.mockResolvedValue({ id, product_version: 4, verification_state: 'verified', region_match: 'exact', input_match: 'compatible', active: false })
    const wrapper = await mountSuspended(StoredSocialMappingReview, { props: { mappingId: id, provider: 'ads4u', productVersion: 3 } })
    await wrapper.get('button').trigger('click')
    const selects = wrapper.findAll('select')
    await selects[0]!.setValue('verified')
    await selects[1]!.setValue('unknown')
    await selects[2]!.setValue('compatible')
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await selects[1]!.setValue('exact')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(api.patchJson).toHaveBeenCalledExactlyOnceWith(`v1/admin/providers/ads4u/mappings/${id}/review`, {
      expected_product_version: 3, expected_verification_state: 'pending', verification_state: 'verified', region_match: 'exact', input_match: 'compatible',
    })
    expect(wrapper.find('form').exists()).toBe(false)
    wrapper.unmount()
  })
  it('propagates review denial to the preview owner', async () => {
    api.patchJson.mockRejectedValue(new ApiRequestError(403, 'Denied'))
    const wrapper = await mountSuspended(StoredSocialMappingReview, { props: { mappingId: id, provider: 'ads4u', productVersion: 3 } })
    await wrapper.get('button').trigger('click')
    const selects = wrapper.findAll('select')
    await selects[0]!.setValue('rejected')
    await selects[1]!.setValue('unknown')
    await selects[2]!.setValue('unknown')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.emitted('denied')).toEqual([[403]])
    wrapper.unmount()
  })
})

it('clears all privileged preview rows when one child loses access', async () => {
  const row = { id, source_fingerprint: 'a'.repeat(64), external_product_id: '123', name: 'Private fixture',
    sync_state: 'staged', service_metadata: { quantity_bounds_valid: true, refill: true, cancel: false }, variants: [] }
  api.getJson.mockResolvedValueOnce({ provider: 'ads4u', source: 'stored_read_only', data_written: false,
    product_count: 2, preview_page: 1, items: [row, { ...row, id: 'other', external_product_id: '124', name: 'Other private fixture' }] })
    .mockRejectedValueOnce(new ApiRequestError(403, 'Denied'))
  const wrapper = await mountSuspended(ProviderProducts)
  await flushPromises()
  expect(wrapper.findAll('article')).toHaveLength(2)
  await wrapper.get('article button').trigger('click')
  await flushPromises()
  expect(wrapper.findAll('article')).toHaveLength(0)
  expect(wrapper.text()).not.toContain('Private fixture')
  expect(wrapper.text()).toContain('ไม่มีสิทธิ์')
  wrapper.unmount()
})
