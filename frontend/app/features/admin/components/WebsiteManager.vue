<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'
import { defaultWebsiteSettings, normalizeWebsiteSettings, websiteSettings, type WebsiteSettings, type WebsiteSectionId, type WebsiteLocale } from '../../../services/website'
import { locales } from '../../../i18n'
import { useSession } from '../../../stores/session'

type HistoryItem = { version: number; created: string; actor: number | string; action?: string; restored_from?: number | null }
type WebsiteResponse = { value: unknown; version: number; history: HistoryItem[] }
const session = useSession()
const { locale } = useI18n()
const th = computed(() => locale.value === 'th')
const copy = (thai: string, english: string) => th.value ? thai : english
const value = reactive<WebsiteSettings>(structuredClone(defaultWebsiteSettings))
const version = ref(0)
const history = ref<HistoryItem[]>([])
const loaded = ref(false)
const loading = ref(false)
const busy = ref(false)
const error = ref('')
const status = ref('')
const previewValue = ref<WebsiteSettings>()
const confirmChange = ref(false)
const announcementStart = ref('')
const announcementEnd = ref('')
const gameIds = ref('')
const productIds = ref('')
const marketLabels = computed(() => [
  ['games', copy('เติมเกม', 'Game top-ups')], ['social', copy('โซเชียล', 'Social services')],
  ['accounts', copy('บัญชีเกม', 'Game accounts')], ['gear', copy('อุปกรณ์เกม', 'Gaming gear')],
  ['membership', copy('สมาชิก', 'Membership')],
] as const)
const socialKeys = ['whatsapp_url', 'line_url', 'facebook_url', 'instagram_url', 'youtube_url'] as const
const imageHosts = new Set(['24term.in.th', 'cdn.24term.in.th', 'cmsassets.rgpub.io', 'images.blz-contentstack.com', 'bnetcmsus-a.akamaihd.net'])
const sortedSections = computed(() => [...value.home.sections].sort((a, b) => a.order - b.order))
const canManage = computed(() => session.account?.permissions.includes('roles') === true && session.account.permissions.includes('publish'))
const sectionNames: Record<WebsiteSectionId, [string, string]> = {
  hero: ['ฮีโร่หน้าแรก', 'Homepage hero'], featured_games: ['เกมแนะนำ', 'Featured games'],
  featured_products: ['สินค้าแนะนำ', 'Featured products'], promotions: ['โปรโมชั่น', 'Promotions'],
  skins: ['สกิน', 'Skins'], events: ['กิจกรรม', 'Events'], news: ['ข่าว', 'News'],
  markets: ['การ์ดหมวดร้าน', 'Market cards'], contact: ['ช่องทางติดต่อ', 'Contact links'],
}
const title = (section: WebsiteSectionId) => sectionNames[section][th.value ? 0 : 1]
const localeOptions = computed(() => locales.map(item => ({ code: item.code as WebsiteLocale, name: item.nativeName ?? item.code })))
watch([value, gameIds, productIds, announcementStart, announcementEnd], () => {
  previewValue.value = undefined
  confirmChange.value = false
}, { deep: true, flush: 'sync' })
function hydrate(response: WebsiteResponse) {
  Object.assign(value, normalizeWebsiteSettings(response.value))
  version.value = response.version
  history.value = response.history ?? []
  gameIds.value = value.home.featured_game_ids.join(', ')
  productIds.value = value.home.featured_product_ids.join(', ')
  announcementStart.value = localDateTime(value.announcement.starts_at)
  announcementEnd.value = localDateTime(value.announcement.ends_at)
  confirmChange.value = false
}
function localDateTime(input: string | null): string {
  if (!input) return ''
  const date = new Date(input)
  if (!Number.isFinite(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
function asIso(input: string): string | null | undefined {
  if (!input) return null
  const date = new Date(input)
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined
}
function secureUrl(input: string): boolean {
  try {
    const url = new URL(input)
    return url.protocol === 'https:' && !!url.hostname && !url.search && !url.hash && !url.username && !url.password && (url.port === '' || url.port === '443')
  } catch { return false }
}
function safeImage(input: string): boolean {
  if (!input) return true
  if (input.startsWith('/')) return !input.includes('..') && !input.startsWith('//') && !input.includes('\\') && /^\/(?:v4|assets|images|api\/v1\/media)\/(?!.*%)[A-Za-z0-9_./-]+\.(?:png|webp|jpe?g|avif|ico|svg)$/i.test(input)
  if (!secureUrl(input)) return false
  try { const url = new URL(input); return imageHosts.has(url.hostname) && /\.(?:png|webp|jpe?g|avif|ico|svg)$/i.test(url.pathname) }
  catch { return false }
}
function localPath(input: string): boolean {
  return !input || (input.startsWith('/') && !input.startsWith('//') && !input.includes('..') && !input.includes('%') && !/[?#]/.test(input) && !input.includes('\\') && !/[\s\x00-\x1f]/.test(input))
}
async function load() {
  if (!canManage.value) {
    error.value = copy('ต้องมีสิทธิ์จัดการบทบาทและเผยแพร่เพื่อเข้าถึงการตั้งค่าเว็บไซต์', 'Website settings require both role management and publish permissions.')
    return
  }
  loading.value = true; loaded.value = false; error.value = ''; status.value = ''; previewValue.value = undefined
  try { hydrate(await api<WebsiteResponse>('admin-center/website')); loaded.value = true }
  catch (failure) { error.value = (failure as Error).message }
  finally { loading.value = false }
}
function ids(input: string): string[] | undefined {
  const tokens = input.split(/[\s,;]+/).filter(Boolean)
  if (tokens.length > 50 || tokens.some(token => !/^[1-9]\d{0,15}$/.test(token)) || new Set(tokens).size !== tokens.length) return undefined
  return tokens
}
function prepare(): WebsiteSettings | undefined {
  error.value = ''
  if (!canManage.value) {
    error.value = copy('ไม่มีสิทธิ์จัดการการตั้งค่าเว็บไซต์', 'You are not authorized to manage website settings.')
    return
  }
  const games = ids(gameIds.value), products = ids(productIds.value)
  if (!games || !products) { error.value = copy('รหัสรายการต้องเป็นตัวเลข ไม่ซ้ำ และไม่เกิน 50 รายการ', 'IDs must be unique numeric values, with at most 50 items.'); return }
  if (!value.brand.name.trim()) { error.value = copy('กรุณาระบุชื่อแบรนด์', 'Enter a brand name.'); return }
  if (!safeImage(value.brand.logo_url) || !safeImage(value.brand.favicon_url) || !safeImage(value.hero.image_url)) {
    error.value = copy('ใช้เฉพาะภาพ HTTPS จากโดเมนที่อนุญาต หรือไฟล์ภายในที่รองรับ', 'Use an approved HTTPS image host or a supported local image path.'); return
  }
  if (!localPath(value.hero.link)) { error.value = copy('ลิงก์ฮีโร่ต้องเป็นเส้นทางภายในเว็บไซต์', 'The hero destination must be a local storefront path.'); return }
  if (value.contact.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.contact.email)) { error.value = copy('รูปแบบอีเมลไม่ถูกต้อง', 'Enter a valid email address.'); return }
  if (value.contact.phone && !/^[0-9 +()\-]*$/.test(value.contact.phone)) { error.value = copy('หมายเลขโทรศัพท์มีอักขระที่ไม่รองรับ', 'The phone number contains unsupported characters.'); return }
  if (socialKeys.some(key => value.contact[key] && !secureUrl(value.contact[key]))) { error.value = copy('ลิงก์โซเชียลต้องใช้ HTTPS ที่ปลอดภัย', 'Social links must use HTTPS.'); return }
  if (value.seo.canonical_url && !secureUrl(value.seo.canonical_url)) { error.value = copy('Canonical URL ต้องใช้ HTTPS', 'Canonical URL must use HTTPS.'); return }
  if (value.announcement.enabled && !value.announcement.text.trim()) { error.value = copy('กรุณาระบุข้อความประกาศก่อนเปิดใช้งาน', 'Enter announcement text before enabling it.'); return }
  if (value.maintenance.enabled && !value.maintenance.message.trim()) { error.value = copy('กรุณาระบุข้อความบำรุงรักษาก่อนเปิดใช้งาน', 'Enter a maintenance message before enabling it.'); return }
  const startsAt = asIso(announcementStart.value), endsAt = asIso(announcementEnd.value)
  if (startsAt === undefined || endsAt === undefined) { error.value = copy('วันเวลาเริ่มต้นหรือสิ้นสุดไม่ถูกต้อง', 'The announcement start or end time is invalid.'); return }
  if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) { error.value = copy('วันสิ้นสุดต้องอยู่หลังวันเริ่มต้น', 'The announcement end must be after its start.'); return }
  return { ...value,
    announcement: { ...value.announcement, starts_at: startsAt, ends_at: endsAt },
    home: { ...value.home, sections: sortedSections.value.map((item, order) => ({ ...item, order })), featured_game_ids: games, featured_product_ids: products },
  }
}
async function submit(action: 'preview' | 'publish' | 'rollback', target_version?: number) {
  if (busy.value) return
  if (!canManage.value) { error.value = copy('ไม่มีสิทธิ์จัดการการตั้งค่าเว็บไซต์', 'You are not authorized to manage website settings.'); return }
  const next = action === 'rollback' ? undefined : prepare()
  if (action !== 'rollback' && !next) return
  if (action === 'publish' && !confirmChange.value) {
    error.value = copy('ยืนยันการเผยแพร่ก่อนดำเนินการ', 'Confirm the publish action before continuing.')
    return
  }
  busy.value = true; error.value = ''; status.value = ''; previewValue.value = undefined
  try {
    const response = await api<WebsiteResponse>('admin-center/website', {
      csrf: session.account?.csrf,
      body: { action, value: next, version: version.value, confirm: action !== 'preview', ...(target_version === undefined ? {} : { target_version }) },
    })
    if (action === 'preview') {
      previewValue.value = normalizeWebsiteSettings(response.value)
      status.value = copy('ตรวจตัวอย่างฉบับร่างแล้ว ยังไม่มีการเผยแพร่', 'Draft preview ready. Nothing has been published.')
    } else {
      hydrate(response)
      websiteSettings.value = normalizeWebsiteSettings(response.value)
      status.value = action === 'rollback' ? copy('กู้คืนรุ่นสำเร็จ', 'Previous version restored.') : copy('เผยแพร่การตั้งค่าเว็บไซต์แล้ว', 'Website settings published.')
    }
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
async function publish() {
  if (!prepare()) return
  if (!window.confirm(copy(`ยืนยันเผยแพร่การตั้งค่าเว็บไซต์รุ่นใหม่จากรุ่น ${version.value} หรือไม่`, `Publish a new website settings version from version ${version.value}?`))) return
  await submit('publish')
}
async function rollback(target: number) {
  if (!canManage.value || target >= version.value) return
  if (!window.confirm(copy(`ยืนยันกู้คืนรุ่น ${target} เป็นรุ่นใหม่ต่อจากรุ่น ${version.value} หรือไม่`, `Restore version ${target} as a new version after version ${version.value}?`))) return
  await submit('rollback', target)
}
function moveSection(id: WebsiteSectionId, delta: -1 | 1) {
  const sections = sortedSections.value
  const index = sections.findIndex(section => section.id === id)
  const target = index + delta
  if (index < 0 || target < 0 || target >= sections.length) return
  const reordered = [...sections]
  const source = reordered[index]
  const destination = reordered[target]
  if (!source || !destination) return
  reordered[index] = destination
  reordered[target] = source
  reordered.forEach((section, order) => { section.order = order })
}
onMounted(load)
</script>

<template>
  <section class="website-manager surface" :aria-busy="loading || busy">
    <div class="website-title"><div><p class="eyebrow">SOCIALONE</p><h2>{{ copy('จัดการเว็บไซต์', 'Website management') }}</h2><p>{{ copy('ตั้งค่าร้านค้าและตรวจฉบับร่างก่อนเผยแพร่', 'Configure the storefront and preview changes before publishing.') }}</p></div><div class="button-row"><span>{{ copy('รุ่น', 'Version') }} {{ version }}</span><button type="button" data-test="website-reload" :disabled="loading || busy" @click="load">{{ copy('โหลดล่าสุด', 'Reload') }}</button></div></div>
    <p v-if="error" role="alert">{{ error }}</p><p v-if="status" role="status">{{ status }}</p>
    <p v-if="loading" role="status">{{ copy('กำลังโหลดการตั้งค่า…', 'Loading website settings…') }}</p>
    <p v-if="!canManage" role="alert">{{ copy('ต้องมีสิทธิ์จัดการบทบาทและเผยแพร่เพื่อเข้าถึงการตั้งค่าเว็บไซต์', 'Website settings require both role management and publish permissions.') }}</p>
    <p v-if="canManage && !loading && !loaded && !error" role="status">{{ copy('โหลดการตั้งค่าเว็บไซต์ก่อนแก้ไข', 'Load website settings before editing.') }}</p>
    <form v-if="canManage && loaded && !loading" class="website-form" @submit.prevent="publish">
      <fieldset :disabled="busy"><legend>{{ copy('แบรนด์และธีม', 'Brand and appearance') }}</legend>
        <label>{{ copy('ชื่อแบรนด์', 'Brand name') }}<input v-model="value.brand.name" maxlength="80" required></label>
        <label>{{ copy('โลโก้ URL', 'Logo URL') }}<input v-model="value.brand.logo_url" type="text" inputmode="url" maxlength="1000" placeholder="https://… or /v4/…"></label>
        <label>{{ copy('Favicon URL', 'Favicon URL') }}<input v-model="value.brand.favicon_url" type="text" inputmode="url" maxlength="1000" placeholder="https://… or /v4/…"></label>
        <label>{{ copy('ธีมเริ่มต้น', 'Default theme') }}<select v-model="value.appearance.theme"><option value="light">{{ copy('สว่าง', 'Light') }}</option><option value="dark">{{ copy('มืด', 'Dark') }}</option></select></label>
        <label>{{ copy('ภาษาเริ่มต้น', 'Default language') }}<select v-model="value.appearance.default_locale"><option v-for="item in localeOptions" :key="item.code" :value="item.code">{{ item.name }} · {{ item.code }}</option></select></label>
      </fieldset>

      <fieldset :disabled="busy"><legend>{{ copy('เมนูส่วนหัว', 'Header navigation') }}</legend>
        <label v-for="[key, label] in marketLabels" :key="key" class="inline-choice"><input v-model="value.header[key]" type="checkbox"> {{ label }}</label>
      </fieldset>

      <fieldset :disabled="busy"><legend>{{ copy('เปิด/ปิดตลาด', 'Market visibility') }}</legend>
        <label v-for="[key, label] in marketLabels" :key="key" class="inline-choice"><input v-model="value.markets[key]" type="checkbox"> {{ label }}</label>
      </fieldset>

      <fieldset :disabled="busy"><legend>{{ copy('ฮีโร่หน้าแรก', 'Homepage hero') }}</legend>
        <label>{{ copy('หัวเรื่อง', 'Title') }}<input v-model="value.hero.title" maxlength="120"></label><label>{{ copy('คำโปรย', 'Subtitle') }}<textarea v-model="value.hero.subtitle" maxlength="500" rows="2"></textarea></label>
        <label>{{ copy('ภาพ', 'Image URL') }}<input v-model="value.hero.image_url" type="text" inputmode="url" maxlength="1000" placeholder="https://… or /v4/…"></label><label>{{ copy('ลิงก์ปลายทาง', 'Destination') }}<input v-model="value.hero.link" maxlength="1000" placeholder="/games"></label>
      </fieldset>

      <fieldset :disabled="busy"><legend>{{ copy('ส่วนหน้าแรกและลำดับ', 'Homepage sections and order') }}</legend>
        <div v-for="(section, index) in sortedSections" :key="section.id" class="website-section-row">
          <label class="inline-choice"><input v-model="section.enabled" type="checkbox"> {{ title(section.id) }}</label>
          <button type="button" :aria-label="copy('เลื่อนขึ้น', 'Move up') + ': ' + title(section.id)" :disabled="index === 0" @click="moveSection(section.id, -1)">↑</button>
          <button type="button" :aria-label="copy('เลื่อนลง', 'Move down') + ': ' + title(section.id)" :disabled="index === sortedSections.length - 1" @click="moveSection(section.id, 1)">↓</button>
          <label>{{ copy('หัวข้อส่วน', 'Section heading') }}<input v-model="section.title" maxlength="120"></label>
          <label class="section-caption">{{ copy('คำโปรยส่วน', 'Section caption') }}<input v-model="section.subtitle" maxlength="500"></label>
        </div>
        <label>{{ copy('รหัสเกมแนะนำ (ตัวเลข คั่นด้วยจุลภาค)', 'Featured game IDs (numeric, comma separated)') }}<input v-model="gameIds" inputmode="numeric" maxlength="900"></label>
        <label>{{ copy('รหัสสินค้าแนะนำ (ตัวเลข คั่นด้วยจุลภาค)', 'Featured product IDs (numeric, comma separated)') }}<input v-model="productIds" inputmode="numeric" maxlength="900"></label>
      </fieldset>

      <fieldset :disabled="busy"><legend>{{ copy('ประกาศและบำรุงรักษา', 'Announcement and maintenance') }}</legend>
        <label class="inline-choice"><input v-model="value.announcement.enabled" type="checkbox"> {{ copy('แสดงประกาศ', 'Show announcement') }}</label><label>{{ copy('ข้อความประกาศ', 'Announcement text') }}<textarea v-model="value.announcement.text" :required="value.announcement.enabled" maxlength="500" rows="2"></textarea></label>
        <label>{{ copy('แสดงตั้งแต่', 'Show from') }}<input v-model="announcementStart" type="datetime-local"></label><label>{{ copy('ซ่อนหลัง', 'Hide after') }}<input v-model="announcementEnd" type="datetime-local" :min="announcementStart || undefined"></label>
        <label class="inline-choice"><input v-model="value.maintenance.enabled" type="checkbox"> {{ copy('เปิดโหมดบำรุงรักษา', 'Enable maintenance mode') }}</label><label>{{ copy('ข้อความบำรุงรักษา', 'Maintenance message') }}<textarea v-model="value.maintenance.message" maxlength="500" rows="2"></textarea></label>
      </fieldset>

      <fieldset :disabled="busy"><legend>{{ copy('ช่องทางติดต่อและโซเชียล', 'Contact and social links') }}</legend>
        <label>{{ copy('อีเมล', 'Email') }}<input v-model="value.contact.email" type="email" maxlength="254"></label><label>{{ copy('โทรศัพท์', 'Phone') }}<input v-model="value.contact.phone" maxlength="32"></label>
        <label v-for="key in socialKeys" :key="key">{{ key.replace('_url', '').replace('_', ' ') }}<input v-model="value.contact[key]" type="url" maxlength="1000"></label>
      </fieldset>

      <fieldset :disabled="busy"><legend>{{ copy('ส่วนท้าย', 'Footer') }}</legend><label>{{ copy('ข้อความส่วนท้าย', 'Footer text') }}<textarea v-model="value.footer.text" maxlength="500" rows="2"></textarea></label></fieldset>
      <fieldset :disabled="busy"><legend>{{ copy('SEO', 'SEO') }}</legend><label>{{ copy('ชื่อหน้า', 'Page title') }}<input v-model="value.seo.title" maxlength="120"></label><label>{{ copy('คำอธิบาย', 'Description') }}<textarea v-model="value.seo.description" maxlength="500"></textarea></label><label>{{ copy('Canonical URL', 'Canonical URL') }}<input v-model="value.seo.canonical_url" type="url" maxlength="1000"></label><label>{{ copy('ดัชนีค้นหา', 'Search indexing') }}<select v-model="value.seo.robots"><option value="noindex">noindex</option><option value="index">index</option></select></label></fieldset>
      <label class="confirm-choice"><input v-model="confirmChange" type="checkbox"> {{ copy('ฉันตรวจสอบการตั้งค่าและต้องการเผยแพร่รุ่นใหม่', 'I reviewed these settings and want to publish a new version.') }}</label>
      <div class="button-row"><button type="button" data-test="website-preview" :disabled="busy" @click="submit('preview')">{{ copy('ดูตัวอย่าง', 'Preview draft') }}</button><button class="primary" type="submit" data-test="website-save" :disabled="busy || !confirmChange">{{ copy('ยืนยันและเผยแพร่', 'Confirm and publish') }}</button></div>
    </form>
    <section v-if="previewValue" class="website-preview" data-test="website-preview-result">
      <h3>{{ copy('ตัวอย่างฉบับร่าง · ยังไม่เผยแพร่', 'Draft preview · not published') }}</h3>
      <div class="preview-brand"><img v-if="previewValue.brand.logo_url" :src="previewValue.brand.logo_url" :alt="previewValue.brand.name"><strong v-else>{{ previewValue.brand.name }}</strong></div>
      <div class="preview-hero"><img v-if="previewValue.hero.image_url" :src="previewValue.hero.image_url" alt=""><h4>{{ previewValue.hero.title || copy('ไม่มีหัวเรื่องฮีโร่', 'No hero title') }}</h4><p>{{ previewValue.hero.subtitle }}</p><span>{{ previewValue.hero.link }}</span></div>
      <p>{{ copy('ธีม', 'Theme') }}: {{ previewValue.appearance.theme }} · {{ copy('ภาษาเริ่มต้น', 'Default language') }}: {{ previewValue.appearance.default_locale }}</p>
      <p v-if="previewValue.announcement.enabled" role="status">{{ previewValue.announcement.text }}<small v-if="previewValue.announcement.starts_at || previewValue.announcement.ends_at"> · {{ previewValue.announcement.starts_at || copy('เริ่มทันที', 'Now') }} → {{ previewValue.announcement.ends_at || copy('ไม่กำหนดวันสิ้นสุด', 'No end date') }}</small></p>
      <p v-if="previewValue.maintenance.enabled" role="status">{{ previewValue.maintenance.message }}</p>
      <p>{{ copy('เมนูส่วนหัว', 'Header links') }}: {{ marketLabels.filter(([key]) => previewValue!.header[key]).map(([, label]) => label).join(' · ') || '—' }}</p>
      <ol><li v-for="section in previewValue.home.sections" :key="section.id" :class="{ 'preview-disabled': !section.enabled }"><strong>{{ section.title || title(section.id) }}</strong><small v-if="section.subtitle">{{ section.subtitle }}</small><span>{{ section.enabled ? copy('แสดง', 'Visible') : copy('ซ่อน', 'Hidden') }}</span></li></ol>
      <div class="preview-markets"><span v-for="[key, label] in marketLabels" :key="key" v-show="previewValue.markets[key]">{{ label }}</span></div>
      <p v-if="previewValue.home.featured_game_ids.length || previewValue.home.featured_product_ids.length">{{ copy('รายการแนะนำ', 'Featured IDs') }}: {{ previewValue.home.featured_game_ids.join(', ') }}{{ previewValue.home.featured_game_ids.length && previewValue.home.featured_product_ids.length ? ' · ' : '' }}{{ previewValue.home.featured_product_ids.join(', ') }}</p>
      <p>{{ [previewValue.contact.email, previewValue.contact.phone, ...socialKeys.map(key => previewValue!.contact[key])].filter(Boolean).join(' · ') }}</p>
      <p>{{ previewValue.footer.text }}</p>
    </section>
    <section class="website-history"><h3>{{ copy('ประวัติรุ่น', 'Version history') }}</h3><p v-if="!history.length">{{ copy('ยังไม่มีประวัติ', 'No history available') }}</p><div v-for="item in history" :key="item.version" class="website-history-row"><span>v{{ item.version }} · {{ item.action || 'saved' }} · {{ item.created }} · {{ item.actor }}</span><button v-if="item.version < version" type="button" data-test="website-rollback" :disabled="busy" @click="rollback(item.version)">{{ copy('กู้คืน', 'Restore') }}</button></div></section>
  </section>
</template>

<style scoped>
.website-manager { display: grid; gap: 1rem; padding: 1rem; min-inline-size: 0; }
.website-title, .website-title > div:last-child, .button-row, .website-history-row { display: flex; align-items: center; justify-content: space-between; gap: .75rem; flex-wrap: wrap; }
.website-title h2, .website-title p { margin: 0; }
.website-form { display: grid; gap: .8rem; min-inline-size: 0; }
.website-form fieldset { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: .8rem; min-inline-size: 0; padding: 1rem; border: 1px solid var(--border); border-radius: var(--radius-control); }
.website-form legend { padding-inline: .4rem; font-weight: 800; color: var(--electric-strong); }
.website-form label { display: grid; gap: .3rem; min-inline-size: 0; font-size: .9rem; }
.website-form label :is(input:not([type=checkbox]), select, textarea) { inline-size: 100%; min-inline-size: 0; max-inline-size: 100%; }
.website-form .inline-choice, .website-form .confirm-choice { display: flex; align-items: center; gap: .55rem; }
.website-section-row { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: .5rem; align-items: center; }
.website-section-row .section-caption { grid-column: 1 / -1; }
.website-section-row button { min-inline-size: 2.75rem; min-block-size: 2.75rem; }
.website-preview, .website-history { padding: .8rem; border: 1px solid var(--border); border-radius: var(--radius-control); background: var(--surface-sunken); }
.website-preview { display: grid; gap: .75rem; }
.preview-brand, .preview-markets { display: flex; align-items: center; gap: .65rem; flex-wrap: wrap; }
.preview-brand img { max-inline-size: min(10rem, 40vw); max-block-size: 3rem; object-fit: contain; }
.preview-hero { padding: 1rem; border-radius: var(--radius-control); background: var(--navy); color: #fff; }
.preview-hero img { max-inline-size: 100%; max-block-size: 12rem; object-fit: contain; }
.preview-hero h4, .preview-hero p { margin-block: .4rem; }
.website-preview ol { display: grid; gap: .4rem; margin: 0; padding-inline-start: 1.5rem; }
.website-preview li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .4rem; }
.website-preview li small { grid-column: 1 / -1; }
.website-preview li.preview-disabled { opacity: .65; }
.preview-markets span { padding: .3rem .6rem; border: 1px solid var(--border); border-radius: 99px; }
.website-history-row { justify-content: flex-start; padding-block: .35rem; border-block-start: 1px solid var(--border); }
@media (max-width: 600px) { .website-title { align-items: flex-start; } }
</style>
