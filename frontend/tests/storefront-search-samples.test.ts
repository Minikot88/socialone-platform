import { flushPromises, mount } from '@vue/test-utils'
import { shallowRef } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { expect, it, vi } from 'vitest'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import StorefrontSearch from '../app/components/StorefrontSearch.vue'
import { makeI18n } from '../app/i18n'
import { PublicKey } from '../app/public-data'
import type { Article } from '../app/services/market'
import { sampleLabel } from '../app/services/sample-label'
import { buildStorefrontSearchResults, type StorefrontSearchPage } from '../app/features/catalog/services/storefront-search'

const api = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api }))

it.each(['th', 'en', 'ar'])('keeps affiliate results local, localized and correctly labelled in %s', async locale => {
  const i18n = await makeI18n(locale)
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: { template: '<div />' } }] })
  await router.push('/' + locale + '/?q=kit')
  const results: StorefrontSearchPage = { items: [
    { kind: 'affiliate_gear', name: 'Kit 1', ref: '101', is_sample: true, route: { path: '/offers/gear', query: { offer: '101' } } },
    { kind: 'affiliate_membership', name: 'Kit 2', ref: '102', route: { path: '/offers/membership', query: { offer: '102' } } },
  ], page: 1, size: 20, total: 2 }
  api.mockResolvedValueOnce(results)
  const wrapper = mount(StorefrontSearch, {
    props: { query: 'kit', fallback: [] },
    global: { plugins: [router, i18n], components: { LocaleLink }, provide: { [PublicKey]: shallowRef() } },
  })
  await flushPromises()
  const gear = wrapper.get('a[href="/' + locale + '/offers/gear?offer=101"]').text()
  const membership = wrapper.get('a[href="/' + locale + '/offers/membership?offer=102"]').text()
  expect(gear).toContain(i18n.global.t('common.marketGear'))
  expect(gear).toContain(sampleLabel(locale))
  expect(membership).toContain(i18n.global.t('common.marketMembership'))
  expect(membership).not.toContain(sampleLabel(locale))
  wrapper.unmount()
})

it('labels generated editorial in the snapshot fallback and server search without labeling real results', async () => {
  const locale = 'th'
  const published: Article = {
    title: 'ชุดจากผู้เผยแพร่', slug: 'published-skin', category: 'skin', game: 'สนามดาวตก',
    summary: '', body: '', region: '', source_url: null, verified: false,
    starts_at: null, ends_at: null, publish_at: '2026-12-12T00:00:00Z',
  }
  const sample: Article & { is_sample: true } = {
    ...published, title: 'ชุดนักบินหางดาว', slug: 'sample-skin-comet-pilot', is_sample: true,
  }
  const i18n = await makeI18n(locale)
  const fallback = buildStorefrontSearchResults([], [], undefined, [sample, published], key => i18n.global.t(key))
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:locale/:rest(.*)*', component: { template: '<div />' } }] })
  await router.push('/th/?q=ชุด')

  let respond: (page: StorefrontSearchPage) => void = () => undefined
  api.mockReturnValueOnce(new Promise<StorefrontSearchPage>(resolve => { respond = resolve }))
  const wrapper = mount(StorefrontSearch, {
    props: { query: 'ชุด', fallback },
    global: { plugins: [router, i18n], components: { LocaleLink }, provide: { [PublicKey]: shallowRef() } },
  })
  const sampleLink = `/th/news/${sample.slug}?source_ref=1`
  const realLink = `/th/news/${published.slug}?source_ref=1`
  expect(wrapper.get(`a[href="${sampleLink}"]`).text()).toContain(sampleLabel(locale))
  expect(wrapper.get(`a[href="${realLink}"]`).text()).not.toContain(sampleLabel(locale))

  respond({ items: [
    { kind: 'skin', name: sample.title, ref: sample.slug, is_sample: true,
      route: { path: `/news/${sample.slug}`, query: { source_ref: '1' } } },
    { kind: 'skin', name: published.title, ref: published.slug,
      route: { path: `/news/${published.slug}`, query: { source_ref: '1' } } },
  ], page: 1, size: 20, total: 2 })
  await flushPromises()
  expect(wrapper.attributes('aria-busy')).toBe('false')
  expect(wrapper.get(`a[href="${sampleLink}"]`).text()).toContain(sampleLabel(locale))
  expect(wrapper.get(`a[href="${realLink}"]`).text()).not.toContain(sampleLabel(locale))
  wrapper.unmount()
})
