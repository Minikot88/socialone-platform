import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { locales, localeCode, makeI18n, messagesFor, localizedPath, stripLocale } from '../app/i18n'
import { money } from '../app/adapters/http/api'

describe('Request-scoped localization', () => {
 it('isolates concurrent SSR locale instances and keeps Thai as the configured fallback', async () => {
  const [en, ar] = await Promise.all([makeI18n('en'), makeI18n('ar')])
  expect(en.global.t('common.home')).toBe('Home')
  expect(ar.global.t('common.home')).toBe('الرئيسية')
  expect(ar.global.t('admin.withdraw')).toBe('سحب من المخزون')
  expect(ar.global.t('admin.translationState')).toBe('حالة الترجمة')
  expect(ar.global.fallbackLocale.value).toBe('th')
  // Exercise fallback independently of whether real interface strings are complete.
  ar.global.mergeLocaleMessage('th', { testOnly: { fallback: 'ค่าเริ่มต้น' } })
  expect(ar.global.t('testOnly.fallback')).toBe('ค่าเริ่มต้น')
  en.global.locale.value = 'th'
  expect(ar.global.locale.value).toBe('ar')
 })
 it('loads requested modules and preserves the page path when changing locale', async () => {
  expect(await messagesFor('en')).toHaveProperty('admin')
  const arabic = await messagesFor('ar')
  expect(arabic.admin).toHaveProperty('withdraw', 'سحب من المخزون')
  expect(arabic.admin).toHaveProperty('translationState', 'حالة الترجمة')
  expect(localizedPath('/ja/shop', 'ar')).toBe('/ar/shop')
  expect(stripLocale('/zh-hant/games/74')).toBe('/games/74')
  expect(localizedPath('/', 'unknown')).toBe('/th/')
 })
 it('formats real THB amounts with Arabic numerals from the request locale', async () => {
  const i18n = await makeI18n('ar')
  const page = mount(defineComponent({ setup: () => () => h('span', money(123456)) }), { global: { plugins: [i18n] } })
  expect(page.text()).toBe(new Intl.NumberFormat('ar', { style: 'currency', currency: 'THB' }).format(1234.56))
  page.unmount()
 })
 it('uses localized game-account filter labels in Indonesian and German', async () => {
  const [id, de] = await Promise.all([makeI18n('id'), makeI18n('de')])
  expect(id.global.t('common.gameAccountGameFilter')).toBe('Permainan')
  expect(id.global.t('common.gameAccountLevel')).toBe('Tingkat')
  expect(id.global.t('admin.game')).toBe('Permainan')
  expect(id.global.t('affiliateAdmin.edit')).toBe('Ubah')
  expect((await makeI18n('ms')).global.t('affiliateAdmin.edit')).toBe('Sunting')
  expect(de.global.t('common.gameAccountLevel')).toBe('Stufe')
 })
 it('localizes the translated day unit, support labels, event category, and banner role', async () => {
  const [es, pt, de, id] = await Promise.all(['es', 'pt', 'de', 'id'].map(makeI18n))
  expect(es.global.t('account.012')).toBe('día')
  expect(pt.global.t('account.012')).toBe('dia')
  expect(de.global.t('adminMarket.tabSupport')).toBe('Hilfe')
  expect(de.global.t('app.011')).toBe('Hilfe')
  expect(de.global.t('content.006')).toBe('Veranstaltungen')
  expect(id.global.t('realContent.roles.banner')).toBe('Spanduk')
 })
 it('accepts BCP 47 script tags while retaining lowercase locale URLs', () => {
  expect(localeCode('zh-Hans')).toBe('zh-hans')
  expect(localizedPath('/zh-Hant/shop/SKU-42?coupon=A#cart', 'zh-Hans')).toBe('/zh-hans/shop/SKU-42?coupon=A#cart')
 })
 it.each(locales)('loads and formats $htmlLang without changing currency or amount', async ({ code, htmlLang }) => {
  const i18n = await makeI18n(code)
  expect(i18n.global.te('ui.cart', code)).toBe(true)
  expect(i18n.global.te('validation.required', code)).toBe(true)
  const page = mount(defineComponent({ setup: () => () => h('span', money(123456)) }), { global: { plugins: [i18n] } })
  expect(page.text()).toBe(new Intl.NumberFormat(htmlLang, { style: 'currency', currency: 'THB' }).format(1234.56))
  page.unmount()
 })
})
