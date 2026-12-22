import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import AdminRecordForm from '../app/features/admin/components/AdminRecordForm.vue'
import { api } from '../app/adapters/http/api'
import { couponRuleLocales, couponRules } from '../app/i18n/couponRules'

vi.mock('../app/adapters/http/api', () => ({ api: vi.fn() }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'test', permissions: ['finance'] } }) }))
beforeEach(() => vi.spyOn(window, 'confirm').mockReturnValue(true))
afterEach(() => vi.restoreAllMocks())

it('preserves coupon conditions on edit and clears scope when changing markets', async () => {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {} } })
  const page = mount(AdminRecordForm, { global: { plugins: [i18n] }, props: { menu: 'promotions', row: {
    id: 'WELCOME', label: 'WELCOME', status: 'scheduled', active: 1, discount: 12, redemptions: 6,
    starts_at: '2030-06-09T15:12:30+07:00', expires_at: '2030-06-10T15:12:30+07:00',
    usage_limit: 100, per_customer_limit: 2, minimum_subtotal: 29950,
    eligible_membership: 'silver', eligible_game_id: 3,
  } } })
  const submit = async () => { await page.get('form').trigger('submit'); await flushPromises() }
  const field = (name: string) => page.get('[name="' + name + '"]')
  expect(page.text()).toContain('Used 6 times')
  await submit()
  expect(api).toHaveBeenLastCalledWith('admin-center/promotions', { csrf: 'test', body: {
    code: 'WELCOME', active: 1, discount: 12, starts_at: '2030-06-09T08:12:30.000Z',
    expires_at: '2030-06-10T08:12:30.000Z', usage_limit: 100, per_customer_limit: 2,
    minimum_subtotal: 29950, eligible_membership: 'silver', eligible_game_id: 3, eligible_product_id: null, confirmed: true,
  } })
  await field('ends').setValue('2025-01-01T12:30')
  await submit()
  expect(api).toHaveBeenCalledTimes(1)
  expect(page.get('[role=alert]').text()).toContain('Expiry')
  await field('ends').setValue('')
  await field('total').setValue('')
  await field('minimum').setValue('9.99')
  await field('scope').setValue('product')
  expect((field('scopeId').element as HTMLInputElement).value).toBe('')
  await field('scopeId').setValue('45')
  await submit()
  expect(api).toHaveBeenLastCalledWith('admin-center/promotions', { csrf: 'test', body: expect.objectContaining({
    expires_at: null, usage_limit: null, minimum_subtotal: 999, eligible_product_id: 45, eligible_game_id: null,
  }) })
  page.unmount()
})

it('renders genuine coupon rule labels and validation in all 14 locales', async () => {
  expect(couponRuleLocales).toHaveLength(14)
  for (const locale of couponRuleLocales) {
    const page = mount(AdminRecordForm, {
      global: { plugins: [createI18n({ legacy: false, locale, messages: { [locale]: {} } })] },
      props: { menu: 'promotions', row: { id: 'WELCOME', label: 'WELCOME', status: 'active', active: 1, redemptions: 2, eligible_game_id: 3 } },
    })
    const rendered = page.text()
    const rules = couponRules[locale]
    for (const key of ['usage', 'starts', 'expires', 'total', 'perAccount', 'minimum', 'membership', 'scope', 'any', 'game', 'product', 'gameId', 'enabled'] as const) {
      expect(rendered, `${locale}.${key}`).toContain(rules[key].replace('{count}', '2'))
    }
    expect(rendered, `${locale}.market scope value`).toContain(rules.gameId)
    await page.get('[name="starts"]').setValue('2020-01-02T12:00')
    await page.get('[name="ends"]').setValue('2020-01-01T12:00')
    await page.get('form').trigger('submit')
    await flushPromises()
    expect(page.get('[role="alert"]').text(), `${locale}.endAfterStart`).toBe(rules.endAfterStart)
    page.unmount()
  }
})

it('enforces coupon discount bounds and suppresses duplicate saves with empty optional rules', async () => {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {} } })
  let finish!: () => void
  vi.mocked(api).mockImplementationOnce(() => new Promise(resolve => { finish = () => resolve({ ok: true }) }))
  const page = mount(AdminRecordForm, { global: { plugins: [i18n] }, props: { menu: 'promotions' } })
  const discount = page.get('input[type="number"]')
  await discount.setValue('0')
  expect((discount.element as HTMLInputElement).checkValidity()).toBe(false)
  await discount.setValue('51')
  expect((discount.element as HTMLInputElement).checkValidity()).toBe(false)
  await discount.setValue('20')
  expect((discount.element as HTMLInputElement).checkValidity()).toBe(true)
  await page.get('input[required][maxlength="30"]').setValue('EMPTY-OPTIONALS')
  await page.get('form').trigger('submit')
  await page.get('form').trigger('submit')
  expect(api).toHaveBeenCalledTimes(1)
  finish()
  await flushPromises()
  expect(api).toHaveBeenCalledWith('admin-center/promotions', { csrf: 'test', body: expect.objectContaining({
    code: 'EMPTY-OPTIONALS', discount: 20, starts_at: null, expires_at: null,
    usage_limit: null, per_customer_limit: null, minimum_subtotal: null,
    eligible_membership: null, eligible_game_id: null, eligible_product_id: null, confirmed: true,
  }) })
  page.unmount()
})
