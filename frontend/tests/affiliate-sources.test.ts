import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { locales, makeI18n } from '../app/i18n'
import { affiliateSourceLocales } from '../app/i18n/affiliate-sources'
import AffiliateSources from '../app/features/admin/components/AffiliateSources.vue'
import { useSession } from '../app/stores/session'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock }))

const baseKeys = Object.keys(affiliateSourceLocales.th).sort()

describe('Affiliate sources localization', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    apiMock.mockReset()
  })

  it('provides complete, nonempty native copy for every supported locale', () => {
    expect(Object.keys(affiliateSourceLocales).sort()).toEqual(locales.map(({ code }) => code).sort())
    for (const { code } of locales) {
      const copy = affiliateSourceLocales[code]
      expect(Object.keys(copy).sort(), code).toEqual(baseKeys)
      for (const [key, text] of Object.entries(copy)) expect(text.trim(), `${code}.${key}`).not.toBe('')
      if (code !== 'th' && code !== 'en') expect(copy.title).not.toBe(affiliateSourceLocales.en.title)
    }
  })

  it.each(locales)('renders and switches native panel copy for $code', async ({ code }) => {
    const i18n = await makeI18n('th')
    const wrapper = mount(AffiliateSources, { global: { plugins: [i18n] } })
    try {
      expect(wrapper.get('h2').text()).toBe(affiliateSourceLocales.th.title)
      i18n.global.locale.value = code
      await flushPromises()
      expect(wrapper.get('h2').text()).toBe(affiliateSourceLocales[code].title)
      expect(wrapper.text()).not.toMatch(/affiliateSources\.[\w.]+|\[(title|networks|partners|feeds)\]/i)
      expect(apiMock).not.toHaveBeenCalled()
    } finally {
      wrapper.unmount()
    }
  })
})

it('loads and pages one feed’s URL policy history and refreshes it after a check', async () => {
  apiMock.mockReset()
  const pinia = createPinia()
  const locale = affiliateSourceLocales.en
  const check = { id: '9007199254740993', outcome: 'validated', created_at: '2026-12-13T04:02:00Z' }
  const older = { id: '9007199254740992', outcome: 'blocked', created_at: '2026-12-12T04:02:00Z' }
  const fresh = { id: '9007199254741200', outcome: 'blocked', created_at: '2026-12-13T05:02:00Z' }
  useSession(pinia).account = {
    id: 1, name: 'QA staff', email: 'staff@example.test', role: 'admin', membership: '', balance: 0,
    csrf: 'synthetic', permissions: ['catalog'],
  }
  apiMock.mockResolvedValueOnce({
    networks: [], partners: [], latest_policy_checks: { 1: check },
    feeds: [{ id: 1, partner_id: 1, type: 'gear', source_url: 'https://feeds.example/quiet', enabled: true }],
  })
  const wrapper = mount(AffiliateSources, { global: { plugins: [pinia, await makeI18n('en')] } })
  try {
    await wrapper.get('button').trigger('click')
    await flushPromises()
    expect(apiMock).toHaveBeenNthCalledWith(1, 'affiliate/staff/sources?include_runs=false')
    await wrapper.findAll('[role=group] button')[2]!.trigger('click')
    const disclosure = wrapper.get('details')
    expect(disclosure.get('summary').text()).toContain(locale.validated)
    expect(disclosure.text()).toContain(locale.history)
    expect(apiMock).toHaveBeenCalledTimes(1)

    apiMock.mockRejectedValueOnce(new Error('Synthetic timeout'))
    disclosure.element.open = true
    await disclosure.trigger('toggle')
    await flushPromises()
    expect(disclosure.get('[role=alert]').text()).toBe('Synthetic timeout')

    apiMock.mockResolvedValueOnce({ checks: [check], next_before_id: check.id })
    await disclosure.get('button').trigger('click')
    await flushPromises()
    expect(disclosure.find('[role=alert]').exists()).toBe(false)
    expect(disclosure.get('[data-policy-check-id]').attributes('data-policy-check-id')).toBe(check.id)

    apiMock.mockResolvedValueOnce({ checks: [older], next_before_id: null })
    await disclosure.findAll('button')[1]!.trigger('click')
    await flushPromises()
    expect(apiMock).toHaveBeenLastCalledWith(`affiliate/staff/feeds/1/policy-checks?before_id=${check.id}`)
    expect(disclosure.get('[data-policy-check-id]').attributes('data-policy-check-id')).toBe(older.id)
    expect(disclosure.findAll('button')[1]!.attributes('aria-disabled')).toBe('true')
    expect(disclosure.get('summary').text()).toContain(locale.validated)

    apiMock.mockResolvedValueOnce({ checks: [check], next_before_id: check.id })
    await disclosure.get('button').trigger('click')
    await flushPromises()
    expect(apiMock).toHaveBeenLastCalledWith('affiliate/staff/feeds/1/policy-checks')
    expect(disclosure.get('[data-policy-check-id]').attributes('data-policy-check-id')).toBe(check.id)

    apiMock.mockResolvedValueOnce(fresh).mockResolvedValueOnce({ checks: [fresh], next_before_id: null })
    const validateButton = wrapper.findAll('button').find(button => button.text() === locale.check)!
    await validateButton.trigger('click')
    await flushPromises()
    expect(apiMock).toHaveBeenCalledWith('affiliate/staff/feeds/1/validate', { body: {}, csrf: 'synthetic' })
    expect(apiMock).toHaveBeenLastCalledWith('affiliate/staff/feeds/1/policy-checks')
    expect(disclosure.get('[data-policy-check-id]').attributes('data-policy-check-id')).toBe(fresh.id)
    expect(disclosure.get('summary').text()).toContain(locale.blocked)
  } finally {
    wrapper.unmount()
  }
})
