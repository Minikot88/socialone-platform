import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import WebsiteManager from '../app/features/admin/components/WebsiteManager.vue'
import { api } from '../app/adapters/http/api'
import { normalizeWebsiteSettings } from '../app/services/website'

const state = vi.hoisted(() => ({ calls: [] as Array<{ path: string; options?: { body: Record<string, unknown> } }> }))
vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(async (path: string, options?: { body: Record<string, unknown> }) => {
  state.calls.push({ path, options })
  if (path === 'admin-center/website' && !options) return { value: {}, version: 4, history: [{ version: 3, actor: 11, created: '2026-12-01T00:00:00Z' }] }
  const body = options?.body ?? {}
  if (body.action === 'preview') return { value: body.value, version: 4, history: [] }
  if (body.action === 'publish') return { value: body.value, version: 5, history: [{ version: 4, actor: 11, created: '2026-12-02T00:00:00Z' }] }
  if (body.action === 'rollback') return { value: {}, version: 6, history: [] }
  throw new Error('Unexpected website API call')
}) }))
vi.mock('../app/stores/session', () => ({ useSession: () => ({ account: { csrf: 'fixture-csrf', permissions: ['roles', 'publish'] } }) }))

const mockApi = vi.mocked(api)
const i18n = () => createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: { en: {} } })

describe('website owner controls', () => {
  beforeEach(() => {
    state.calls.length = 0
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })
  afterEach(() => vi.restoreAllMocks())

  it('previews without publishing, publishes with explicit confirmation, and rolls back a prior version', async () => {
    const page = mount(WebsiteManager, { global: { plugins: [i18n()] } })
    await flushPromises()
    expect(page.text()).toContain('Website management')
    await page.get('input').setValue('SocialOne Local')
    await page.get('[data-test="website-preview"]').trigger('click')
    await flushPromises()
    expect(mockApi.mock.calls.at(-1)?.[0]).toBe('admin-center/website')
    expect(state.calls.at(-1)?.options?.body).toMatchObject({ action: 'preview', version: 4, confirm: false })
    expect(page.get('[data-test="website-preview-result"]').text()).toContain('SocialOne Local')
    expect(page.text()).toContain('Nothing has been published')

    await page.get('.confirm-choice input[type="checkbox"]').setValue(true)
    await page.get('.website-form').trigger('submit')
    await flushPromises()
    expect(window.confirm).toHaveBeenCalledOnce()
    expect(state.calls.at(-1)?.options).toMatchObject({ csrf: 'fixture-csrf', body: { action: 'publish', version: 4, confirm: true } })
    expect(page.text()).toContain('Version 5')

    await page.get('[data-test="website-rollback"]').trigger('click')
    await flushPromises()
    expect(state.calls.at(-1)?.options?.body).toMatchObject({ action: 'rollback', version: 5, target_version: 4, confirm: true })
    expect(page.text()).toContain('Version 6')
    page.unmount()
  })

  it('normalizes incomplete values and drops unsafe URLs and invalid featured IDs', () => {
    const settings = normalizeWebsiteSettings({ brand: { name: 'Example', logo_url: 'javascript:alert(1)' },
      home: { featured_game_ids: ['12', '../x', '12', '99999999999999999'] }, hero: { image_url: 'http://example.org/hero.jpg' } })
    expect(settings.brand.name).toBe('Example')
    expect(settings.brand.logo_url).toBe('')
    expect(settings.hero.image_url).toBe('')
    expect(settings.home.featured_game_ids).toEqual(['12'])
    expect(settings.header).toMatchObject({ games: true, social: true, accounts: true, gear: true, membership: true })
    expect(settings.appearance.default_locale).toBe('th')
  })
})
