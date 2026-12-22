import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, reactive } from 'vue'
import AdminMarket from '../app/features/admin/pages/AdminMarket.vue'
import { api } from '../app/adapters/http/api'
import { locales, makeI18n, messagesFor } from '../app/i18n'

const state = vi.hoisted(() => ({
  account: { csrf: 'test-csrf', permissions: [] as string[] },
  query: { tab: '', record: 'record:keep' },
}))
vi.mock('../app/adapters/http/api', () => ({ api: vi.fn(), money: (amount: number) => String(amount / 100) }))
vi.mock('../app/stores/session', async () => {
  const { reactive } = await import('vue')
  const session = reactive(state)
  return { useSession: () => session }
})
vi.mock('vue-router', () => ({ useRoute: () => ({ query: state.query }) }))

const mockApi = vi.mocked(api)
const resourceKeys = ['002', '003', '004', '005', 'tabSeo', 'tabProviders', 'tabAssets', 'tabSupport']
const tabKeys = ['tabSeo', 'tabProviders', '003', '004', 'tabAssets', '005', 'tabSupport', 'review24Social']
const paths = ['seo', 'providers', 'products', 'content', 'assets', 'finance', 'support', 'social-review']
const review24SocialLabels: Record<string, string> = {
  th: 'ตรวจสอบบริการ 24Social', en: 'Review 24Social services',
  'zh-hans': '审核 24Social 服务', 'zh-hant': '審查 24Social 服務',
  ja: '24Socialのサービスを審査', ko: '24Social 서비스 검토',
  id: 'Tinjau layanan 24Social', ms: 'Semak perkhidmatan 24Social',
  vi: 'Xét duyệt dịch vụ 24Social', es: 'Revisar los servicios de 24Social',
  pt: 'Revisar serviços da 24Social', fr: 'Examiner les services 24Social',
  de: '24Social-Dienste prüfen', ar: 'مراجعة خدمات 24Social',
}
const adminCenterChromeLabels: Record<string, Record<string, string>> = {
  th: { notImported: 'กำลังรอนำเข้าฐานข้อมูล', loading: 'กำลังโหลดรายการ…', navigation: 'เมนู Admin Center', next: 'ถัดไป', itemsPerPage: 'รายการต่อหน้า' },
  en: { notImported: 'Waiting for database import', loading: 'Loading records…', navigation: 'Admin Center menu', next: 'Next', itemsPerPage: 'Items per page' },
  'zh-hans': { notImported: '等待导入数据库', loading: '正在加载记录…', navigation: '管理中心菜单', next: '下一页', itemsPerPage: '每页条数' },
  'zh-hant': { notImported: '等待匯入資料庫', loading: '正在載入紀錄…', navigation: '管理中心選單', next: '下一頁', itemsPerPage: '每頁筆數' },
  ja: { notImported: 'データベースへの取り込み待ち', loading: 'レコードを読み込み中…', navigation: '管理センターのメニュー', next: '次へ', itemsPerPage: '1ページあたりの表示件数' },
  ko: { notImported: '데이터베이스로 가져오기 대기 중', loading: '기록을 불러오는 중…', navigation: '관리 센터 메뉴', next: '다음', itemsPerPage: '페이지당 항목 수' },
  id: { notImported: 'Menunggu impor ke basis data', loading: 'Memuat entri…', navigation: 'Menu pusat admin', next: 'Berikutnya', itemsPerPage: 'Entri per halaman' },
  ms: { notImported: 'Menunggu import ke pangkalan data', loading: 'Memuatkan rekod…', navigation: 'Menu pusat pentadbiran', next: 'Seterusnya', itemsPerPage: 'Rekod setiap halaman' },
  vi: { notImported: 'Đang chờ nhập vào cơ sở dữ liệu', loading: 'Đang tải bản ghi…', navigation: 'Trình đơn quản trị', next: 'Tiếp theo', itemsPerPage: 'Số mục mỗi trang' },
  es: { notImported: 'Pendiente de importación a la base de datos', loading: 'Cargando registros…', navigation: 'Menú de administración', next: 'Siguiente', itemsPerPage: 'Registros por página' },
  pt: { notImported: 'Aguardando importação para o banco de dados', loading: 'Carregando registros…', navigation: 'Menu de administração', next: 'Próxima', itemsPerPage: 'Registros por página' },
  fr: { notImported: 'En attente d’importation dans la base de données', loading: 'Chargement des éléments…', navigation: 'Menu d’administration', next: 'Suivant', itemsPerPage: 'Éléments par page' },
  de: { notImported: 'Datenbankimport ausstehend', loading: 'Einträge werden geladen…', navigation: 'Verwaltungsmenü', next: 'Weiter', itemsPerPage: 'Einträge pro Seite' },
  ar: { notImported: 'بانتظار استيراد قاعدة البيانات', loading: 'جارٍ تحميل السجلات…', navigation: 'قائمة مركز الإدارة', next: 'التالي', itemsPerPage: 'العناصر في كل صفحة' },
}
const text: Record<'th' | 'en' | 'ar', Record<string, string>> = {
  th: {
    '002': 'หมวดงานผู้ดูแล', '003': 'สินค้าและสต็อก', '004': 'ข่าวและเนื้อหา', '005': 'การเงินทดสอบ',
    tabSeo: 'SEO และภาษา', tabProviders: 'ผู้ให้บริการและราคา', tabAssets: 'คลังสื่อ', tabSupport: 'ฝ่ายช่วยเหลือ', review24Social: 'ตรวจสอบบริการ 24Social',
  },
  en: {
    '002': 'Admin sections', '003': 'Products & Stock', '004': 'News & Content', '005': 'Test Finance',
    tabSeo: 'SEO & Languages', tabProviders: 'Providers & Pricing', tabAssets: 'Asset Library', tabSupport: 'Support', review24Social: 'Review 24Social services',
  },
  ar: {
    '002': 'أقسام الإدارة', '003': 'المنتجات والمخزون', '004': 'الأخبار والمحتوى', '005': 'الشؤون المالية التجريبية',
    tabSeo: 'تحسين محركات البحث واللغات', tabProviders: 'المزوّدون والأسعار', tabAssets: 'مكتبة الأصول', tabSupport: 'الدعم', review24Social: 'مراجعة خدمات 24Social',
  },
}
const roleCases = [
  { name: 'support', permissions: ['support'], indexes: [0, 3, 6] },
  { name: 'provider', permissions: ['provider'], indexes: [1] },
  { name: 'catalog', permissions: ['catalog'], indexes: [1, 2, 4, 7] },
  { name: 'publish', permissions: ['publish'], indexes: [7] },
  { name: 'finance', permissions: ['finance'], indexes: [5] },
]
const providerInfo = { read_enabled: false, key_configured: false, live_dispatch: false, sync_interval: 60,
  counts: [], balance: [], sync: [] }
const SocialCatalogAdminStub = defineComponent({
  props: { serviceId: { type: String, default: '' } },
  template: '<div data-test="social-catalog-admin-stub" :data-service-id="serviceId" />',
})

async function mountMarket(locale: 'th' | 'en' | 'ar', permissions: string[], tab = '', record = 'record:keep') {
  state.account = { csrf: 'test-csrf', permissions }
  state.query = { tab, record }
  const page = mount(AdminMarket, {
    global: {
      plugins: [await makeI18n(locale)],
      stubs: {
        LocaleLink: true, ShopFinance: true, ProviderCatalog: true, SeoCenter: true, InventoryManager: true,
        AssetManager: true, GameContentCenter: true, GameContentDetails: true, SupportDesk: true, SocialCatalogAdmin: SocialCatalogAdminStub,
      },
    },
  })
  await flushPromises()
  return page
}

describe('Admin Market tab localization and access', () => {
  beforeEach(() => {
    mockApi.mockReset().mockImplementation(async (path: string) => {
      if (path === 'admin/game-provider') return providerInfo
      if (path === 'shop/staff/products') return { products: [] }
      if (path === 'market/staff/articles') return { articles: [] }
      throw new Error('Unexpected API request: ' + path)
    })
  })

  it.each(['th', 'en', 'ar'] as const)('renders translated visible tabs and navigation label in %s', async locale => {
    const page = await mountMarket(locale, ['provider', 'catalog', 'support', 'finance'])
    const nav = page.get('nav.admin-tabs')
    expect(nav.attributes('aria-label')).toBe(text[locale]['002'])
    expect(nav.findAll('button').map(button => button.text())).toEqual(tabKeys.map(key => text[locale][key]))
    expect(nav.findAll('button').map(button => button.attributes('aria-pressed'))).toEqual(paths.map((_, i) => String(i === 1)))
    page.unmount()
  })

  it.each(roleCases)('retains the same $name permission-filtered tabs', async ({ permissions, indexes }) => {
    const page = await mountMarket('en', permissions)
    const expected = indexes.map(index => text.en[tabKeys[index]])
    expect(page.get('nav.admin-tabs').findAll('button').map(button => button.text())).toEqual(expected)
    page.unmount()
  })

  it('keeps the requested tab query and catalog/publish social-review deep link behavior', async () => {
    const financePage = await mountMarket('en', ['finance', 'support'], 'finance')
    const finance = financePage.get('nav.admin-tabs button[aria-pressed="true"]')
    expect(finance.text()).toBe(text.en['005'])
    await financePage.get('nav.admin-tabs button[aria-pressed="false"]').trigger('click')
    expect(state.query).toEqual({ tab: 'finance', record: 'record:keep' })
    financePage.unmount()

    mockApi.mockResolvedValue({ products: [] })
    const reviewPage = await mountMarket('en', ['catalog', 'publish'], 'social-review', 'service:42')
    expect(reviewPage.get('nav.admin-tabs').findAll('button').map(button => button.text()))
      .toEqual([text.en.tabProviders, text.en['003'], text.en.tabAssets, text.en.review24Social])
    expect(reviewPage.find('[data-test="social-catalog-admin-stub"]').exists()).toBe(true)
    expect(reviewPage.get('[data-test="social-catalog-admin-stub"]').attributes('data-service-id')).toBe('service:42')
    expect(state.query).toEqual({ tab: 'social-review', record: 'service:42' })
    reviewPage.unmount()
  })

  it('mounts social review for catalog or publish, unmounts without permission, and preserves direct service selection', async () => {
    for (const permissions of [['catalog'], ['publish']]) {
      const page = await mountMarket('en', permissions, 'social-review', 'svc-77')
      expect(page.get('nav.admin-tabs').text()).toContain(text.en.review24Social)
      expect(page.get('[data-test="social-catalog-admin-stub"]').attributes('data-service-id')).toBe('svc-77')
      page.unmount()
    }
    for (const permissions of [[], ['finance'], ['support']]) {
      const page = await mountMarket('en', permissions, 'social-review', 'svc-77')
      expect(page.find('nav.admin-tabs').text()).not.toContain(text.en.review24Social)
      expect(page.find('[data-test="social-catalog-admin-stub"]').exists()).toBe(false)
      page.unmount()
    }

    const page = await mountMarket('en', ['catalog', 'publish'], 'social-review', 'svc-77')
    expect(page.find('[data-test="social-catalog-admin-stub"]').exists()).toBe(true)
    await page.get('nav.admin-tabs button[aria-pressed="false"]').trigger('click')
    expect(page.find('[data-test="social-catalog-admin-stub"]').exists()).toBe(false)
    await page.findAll('nav.admin-tabs button').find(button => button.text() === text.en.review24Social)!.trigger('click')
    expect(page.get('[data-test="social-catalog-admin-stub"]').attributes('data-service-id')).toBe('svc-77')
    reactive(state).account.permissions = []
    await flushPromises()
    expect(page.find('[data-test="social-catalog-admin-stub"]').exists()).toBe(false)
    expect(page.get('nav.admin-tabs').text()).not.toContain(text.en.review24Social)
    page.unmount()
  })

  it('has the navigation and seven tab keys in every locale resource', async () => {
    const resources = await Promise.all(locales.map(async ({ code }) => ({
      code,
      resource: (await messagesFor(code)).adminMarket as Record<string, string>,
    })))
    for (const { code, resource } of resources) {
      for (const key of resourceKeys) expect(resource[key], `${code}.adminMarket.${key}`).toBeTruthy()
      expect((await messagesFor(code)).adminCenter.review24Social, `${code}.adminCenter.review24Social`).toBeTruthy()
    }
  })

  it('localizes the 24Social review action in all 14 packs and preserves the provider brand', async () => {
    for (const { code } of locales) {
      const label = (await messagesFor(code)).adminCenter.review24Social
      expect(label, `${code}.adminCenter.review24Social`).toBe(review24SocialLabels[code])
      expect(label, `${code} provider brand`).toContain('24Social')
    }
  })

  it('keeps Admin Center loading, navigation, pagination and import labels aligned in all locales', async () => {
    for (const { code } of locales) {
      const resource = (await messagesFor(code)).adminCenter as Record<string, string>
      for (const key of ['notImported', 'loading', 'navigation', 'next', 'itemsPerPage']) {
        expect(resource[key], `${code}.adminCenter.${key}`).toBe(adminCenterChromeLabels[code]![key])
      }
    }
  })
})
