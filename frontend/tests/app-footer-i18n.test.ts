import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import App from '../app/components/layout/StorefrontShell.vue'
import LocaleLink from '../app/components/navigation/LocaleLink.vue'
import { locales, makeI18n, messagesFor } from '../app/i18n'

const apiMock = vi.hoisted(() => vi.fn())
vi.mock('../app/adapters/http/api', () => ({ api: apiMock, money: vi.fn(), observeUnauthorized: vi.fn() }))

const appPage = defineComponent({ template: '<main />' })
const expectedByLocale: Record<string, string[]> = {
  ar: ['من نحن', 'الأسئلة الشائعة', 'قاعدة المعرفة', 'إعدادات ملفات تعريف الارتباط'],
  de: ['Über uns', 'Häufige Fragen', 'Wissensdatenbank', 'Cookie-Einstellungen'],
  en: ['About us', 'Frequently asked questions', 'Knowledge base', 'Cookie settings'],
  es: ['Acerca de nosotros', 'Preguntas frecuentes', 'Base de conocimiento', 'Configuración de cookies'],
  fr: ['À propos de nous', 'Questions fréquentes', 'Base de connaissances', 'Paramètres des cookies'],
  id: ['Tentang kami', 'Pertanyaan umum', 'Pusat pengetahuan', 'Pengaturan cookie'],
  ja: ['SocialOneについて', 'よくある質問', 'ナレッジベース', 'Cookieの設定'],
  ko: ['회사 소개', '자주 묻는 질문', '지식 베이스', '쿠키 설정'],
  ms: ['Tentang kami', 'Soalan lazim', 'Pangkalan pengetahuan', 'Tetapan kuki'],
  pt: ['Sobre nós', 'Perguntas frequentes', 'Base de conhecimento', 'Configurações de cookies'],
  th: ['เกี่ยวกับเรา', 'คำถามที่พบบ่อย', 'ฐานความรู้', 'ตั้งค่าคุกกี้'],
  vi: ['Về chúng tôi', 'Câu hỏi thường gặp', 'Cơ sở kiến thức', 'Cài đặt cookie'],
  'zh-hans': ['关于我们', '常见问题', '知识库', 'Cookie 设置'],
  'zh-hant': ['關於我們', '常見問題', '知識庫', 'Cookie 設定'],
}
const keys = ['014', '015', '016', '017']
const paths = ['/about', '/faq', '/knowledge', '/policies/cookies']
const disclaimerKeys = ['app.paymentUnavailable']
const expectedDisclaimers: Partial<Record<string, string[]>> = {
  en: ['Payment and deposit methods are not currently available.'],
  ar: ['لا تتوفر حاليًا وسائل للدفع أو الإيداع.'],
}

describe('Localized storefront footer', () => {
  it.each(locales)('shows localized links and payment availability in $code', async ({ code }) => {
    apiMock.mockResolvedValue({ user: null })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:locale/:pathMatch(.*)*', component: appPage }],
    })
    await router.push(`/${code}/`)
    const i18n = await makeI18n(code)
    const page = mount(App, {
      global: {
        plugins: [createPinia(), router, i18n],
        components: { LocaleLink },
        stubs: { LanguageSwitcher: true, CustomerNavigation: true, SearchBreadcrumbs: true, Toaster: true },
      },
    })
    await flushPromises()

    const footer = page.get('footer')
    keys.forEach((key, index) => {
      const link = footer.get(`a[href="/${code}${paths[index]}"]`)
      expect(link.text()).toBe(expectedByLocale[code][index])
    })
    const disclaimers = disclaimerKeys.map(key => {
      expect(i18n.global.te(key, code), `${code} ${key}`).toBe(true)
      const message = i18n.global.t(key)
      expect(message.trim()).not.toBe('')
      return message
    })
    if (expectedDisclaimers[code]) expect(disclaimers).toEqual(expectedDisclaimers[code])
    expect(footer.get('.footer-brand small').text()).toBe(disclaimers.join(''))
    for (const label of ['Local Preview', 'Test Wallet', 'Demo', 'Prototype', 'V4']) {
      expect(footer.text()).not.toContain(label)
    }
    expect(footer.text()).not.toContain('Knowledge Base')
    page.unmount()
  })

  it('provides the payment availability key in every locale resource', async () => {
    const resources = await Promise.all(locales.map(async ({ code }) => ({
      code,
      app: (await messagesFor(code)).app as Record<string, string>,
    })))
    for (const resource of resources) {
      expect(resource.app.paymentUnavailable, `${resource.code} app.paymentUnavailable`).toBeTruthy()
    }
  })
})
