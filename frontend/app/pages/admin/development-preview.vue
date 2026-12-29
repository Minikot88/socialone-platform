<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import { productArtwork } from '~/utils/product-artwork'
import { blockerLabel } from '~/utils/catalog-readiness'

type Card = {
  id: string; name: string; status: string; product_type: string; variant_count: number
  market: { name: string; code: string; active: boolean; currency_code: string }
  categories: Array<{ id: string; name: string; active: boolean }>
  images: Array<{ artwork_url: string; alt_text: string | null; is_primary: boolean }>
}
type Page<T> = { data: T[]; page: number; pageSize: number; total: number }
type Package = {
  id: string; name: string; status: string; quantity: string; unit: string; fulfillment_mode: string
  sku: string | null; game_quantity?: string | null; game_currency: string | null; region_code: string | null; source_count: number
  sources: Array<{ provider: string; product_id: string; variant_id: string; availability: string;
    verification_state: string; active: boolean; region_match: string; input_match: string;
    input_requirements: { state: string; fields: Array<{ name: string; requirement: string }> } | null;
    cost: { cost_numeric: string; currency_code: string; pricing_basis: string; observed_at: string; fresh_until: string | null } | null }>
  price: { currency_code: string; retail_minor: string } | null; stock_available: number | null
  input: { version: number; status: string; fields: Array<{ field_key: string; label: string; value_type: string; required: boolean; sensitive: boolean;
    validation: { min?: number; max?: number; pattern?: string; options?: string[] } | null }> } | null
}
type Detail = {
  product: Card & { description: string | null; game_code: string | null; publisher: string | null; region_policy: string | null; servers: Array<{
    region_code: string; server_code: string; label: string; active: boolean; verified_at: string | null
  }> }
  packages: Page<Package>
  publication: { eligible: boolean; blockers: string[] }
}

const { $api } = useNuxtApp()
if (import.meta.server) useResponseHeader('cache-control').value = 'private, no-store'
const { locale } = useI18n()
const resolvePath = useLocalePath()
const route = useRoute()
const formatMoney = useCurrencyPrecision()
const english = computed(() => locale.value === 'en')
const label = (thai: string, en: string) => english.value ? en : thai
const kinds = [
  ['game', 'เกม', 'Games'], ['social_service', 'โซเชียลมีเดีย', 'Social services'], ['gear', 'อุปกรณ์เกมมิ่ง', 'Gear'],
  ['membership', 'สมาชิกดิจิทัล', 'Memberships'], ['mobile', 'เติมเงินมือถือ', 'Mobile top-up'], ['prepaid', 'บัตรเติมเงิน', 'Prepaid'],
] as const
const textQuery = (value: unknown) => typeof value === 'string' ? value : ''
const productId = computed(() => textQuery(route.query.product))
const search = computed(() => textQuery(route.query.q).trim().slice(0, 120))
const kind = computed(() => kinds.find(entry => entry[0] === route.query.type)?.[0] ?? '')
const page = computed(() => {
  const value = Number(textQuery(route.query.page))
  return Number.isSafeInteger(value) && value >= 1 && value <= 1_000_000 ? value : 1
})
const searchDraft = ref(search.value)
const kindDraft = ref<string>(kind.value)
const listing = shallowRef<Page<Card> | null>(null)
const detail = shallowRef<Detail | null>(null)
const state = ref<'loading' | 'ready' | 'sign-in' | 'denied' | 'missing' | 'error'>('loading')
const endpoint = 'v1/catalog/admin/development-preview'
let controller: AbortController | undefined

async function load() {
  controller?.abort()
  const request = new AbortController()
  controller = request
  listing.value = null
  detail.value = null
  state.value = 'loading'
  const args = { signal: request.signal, cache: 'no-store' as const }
  const query = new URLSearchParams({ page: String(page.value) })
  try {
    const id = productId.value
    if (id) {
      const result = await $api.getJson<Detail>(`${endpoint}/${encodeURIComponent(id)}?${query}`, args)
      if (request.signal.aborted) return
      if (result.product.id !== id) throw new Error('Unexpected preview response')
      detail.value = result
    } else {
      if (search.value) query.set('q', search.value)
      if (kind.value) query.set('productType', kind.value)
      const result = await $api.getJson<Page<Card>>(`${endpoint}?${query}`, args)
      if (request.signal.aborted) return
      listing.value = result
    }
    state.value = 'ready'
  } catch (error) {
    if (request.signal.aborted) return
    const status = error instanceof ApiRequestError ? error.status : null
    state.value = status === 401 ? 'sign-in' : status === 403 ? 'denied' : status === 404 ? 'missing' : 'error'
  }
}

const target = (query: Record<string, string | undefined> = {}) => resolvePath({ path: '/admin/development-preview', query })
const listQuery = computed(() => ({ q: search.value || undefined, type: kind.value || undefined }))
const resultPage = computed(() => detail.value?.packages ?? listing.value)
const lastPage = computed(() => Math.max(1, Math.ceil((resultPage.value?.total ?? 0) / (resultPage.value?.pageSize ?? 12))))
const pageUrl = (n: number) => target({ ...listQuery.value, product: productId.value || undefined, page: n > 1 ? String(n) : undefined })
const loginUrl = computed(() => resolvePath({ path: '/auth/login', query: { returnTo: target({ ...listQuery.value, product: productId.value || undefined }) } }))

function submitSearch() {
  void navigateTo(target({ q: searchDraft.value.trim() || undefined, type: kindDraft.value || undefined }))
}
function image(row: Card) {
  return productArtwork({ fromCatalogProductImagesProductId: row.images })
}
function approvedImages(row: Card) {
  const seen = new Set<string>()
  return row.images.flatMap(image => {
    const url = productArtwork({ fromCatalogProductImagesProductId: [image] })
    if (!url || seen.has(url)) return []
    seen.add(url)
    return [{ url, alt: image.alt_text, primary: image.is_primary }]
  }).sort((a, b) => Number(b.primary) - Number(a.primary))
}
function categoryNames(row: Card) { return row.categories.map(category => category.name).join(', ') }
function kindLabel(value: string) {
  const type = kinds.find(entry => entry[0] === value)
  return type ? label(type[1], type[2]) : value
}
function stateLabel(value: string) {
  if (value === 'draft') return label('ฉบับร่าง', 'Draft')
  if (value === 'published') return label('เผยแพร่แล้ว', 'Published')
  if (value === 'active') return label('เปิดใช้งาน', 'Active')
  if (value === 'inactive') return label('ยังไม่เปิดใช้งาน', 'Inactive')
  const states: Record<string, [string, string]> = {
    retired: ['เลิกใช้', 'Retired'], pending: ['รอตรวจสอบ', 'Pending'], verified: ['ยืนยันแล้ว', 'Verified'],
    rejected: ['ไม่ผ่านการตรวจสอบ', 'Rejected'], available: ['พร้อมให้บริการ', 'Available'],
    unavailable: ['ไม่พร้อมให้บริการ', 'Unavailable'], unknown: ['ยังไม่ทราบ', 'Unknown'],
    exact: ['ตรงกัน', 'Exact'], compatible: ['เข้ากันได้', 'Compatible'],
    automatic: ['อัตโนมัติ', 'Automatic'], manual: ['เจ้าหน้าที่', 'Manual'], redirect: ['เปลี่ยนเส้นทาง', 'Redirect'],
    global: ['ทั่วโลก', 'Global'], region_locked: ['จำกัดภูมิภาค', 'Region locked'], unspecified: ['ยังไม่ทราบ', 'Unknown'],
    required: ['บังคับ', 'Required'], per_product_unverified: ['ต้องตรวจสอบรายสินค้า', 'Unverified per product'],
    partial: ['ยืนยันบางส่วน', 'Partially verified'], verified_no_extra_fields: ['ยืนยันว่าไม่มีช่องเพิ่มเติม', 'Verified: no extra fields'],
  }
  const translated = Object.hasOwn(states, value) ? states[value] : undefined
  if (translated) return label(translated[0], translated[1])
  return value
}

function approvedPrice(price: Package['price']) {
  if (!price || typeof price.currency_code !== 'string' || typeof price.retail_minor !== 'string'
    || !/^[A-Z]{3}$/u.test(price.currency_code) || !/^\d{1,30}$/u.test(price.retail_minor)) {
    return label('ยังไม่กำหนดราคาที่อนุมัติ', 'Approved price not set')
  }
  return formatMoney(price.retail_minor, price.currency_code, english.value ? 'en-GB' : 'th-TH')
}
function gameAmount(item: Package) {
  const quantity = item.game_quantity
  return typeof quantity === 'string' && /^\d+(?:\.\d+)?$/u.test(quantity) ? quantity : label('ยังไม่ทราบ', 'Unknown')
}
function recheckOnReturn() {
  if (document.visibilityState === 'visible') void load()
}
let stop: (() => void) | undefined
onMounted(() => {
  stop = watch([productId, search, kind, page], () => {
    searchDraft.value = search.value
    kindDraft.value = kind.value
    void load()
  }, { immediate: true })
  document.addEventListener('visibilitychange', recheckOnReturn)
})
onBeforeUnmount(() => {
  stop?.()
  controller?.abort()
  document.removeEventListener('visibilitychange', recheckOnReturn)
})
useSeoMeta({ robots: 'noindex, nofollow' })
</script>

<template>
  <AdminWorkspace>
    <section class="catalog-preview">
      <header>
        <h1>{{ label('ตัวอย่างหน้าร้านจากข้อมูลจริง', 'Storefront development preview') }}</h1>
        <p>{{ label('แสดงสินค้าจากแค็ตตาล็อก รวมถึงฉบับร่าง สำหรับผู้มีสิทธิ์จัดการแค็ตตาล็อก', 'Browse stored catalog products, including drafts, with catalog management access.') }}</p>
      </header>
      <nav class="preview-links" :aria-label="label('แหล่งข้อมูลแค็ตตาล็อก', 'Catalog sources')">
        <NuxtLink class="button-secondary" :to="resolvePath('/admin/catalog')">{{ label('จัดการแค็ตตาล็อก', 'Manage catalog') }}</NuxtLink>
        <NuxtLink class="button-secondary" :to="resolvePath('/admin/provider-products')">{{ label('ข้อมูลต้นทางจาก Provider', 'Stored provider catalog') }}</NuxtLink>
        <NuxtLink v-if="productId" class="button-secondary" :to="target(listQuery)">{{ label('กลับรายการตัวอย่าง', 'Back to preview list') }}</NuxtLink>
      </nav>
      <nav class="preview-links" :aria-label="label('รายการต้นทางที่จัดเก็บ', 'Stored source records')">
        <NuxtLink class="button-secondary" :to="resolvePath({ path: '/admin/provider-products', query: { provider: 'rexzy', system: 'game-topup' } })">Rexzy · {{ label('เกม', 'Games') }}</NuxtLink>
        <NuxtLink class="button-secondary" :to="resolvePath({ path: '/admin/provider-products', query: { provider: 'rexzy', system: 'mobile-topup' } })">Rexzy · {{ label('มือถือ', 'Mobile') }}</NuxtLink>
        <NuxtLink class="button-secondary" :to="resolvePath({ path: '/admin/provider-products', query: { provider: 'rexzy', system: 'cash-card' } })">Rexzy · {{ label('บัตรเติมเงิน', 'Prepaid') }}</NuxtLink>
        <NuxtLink class="button-secondary" :to="resolvePath({ path: '/admin/provider-products', query: { provider: 'ads4u' } })">ADS4U · {{ label('บริการโซเชียล', 'Social services') }}</NuxtLink>
        <NuxtLink class="button-secondary" :to="resolvePath({ path: '/admin/provider-products', query: { provider: 'byshop' } })">BYShop · {{ label('ข้อมูลที่จัดเก็บ', 'Stored records') }}</NuxtLink>
      </nav>

      <p v-if="state === 'loading'" class="state-panel" role="status">{{ label('กำลังอ่านแค็ตตาล็อก…', 'Loading catalog…') }}</p>
      <p v-else-if="state === 'sign-in'" class="state-panel" role="alert">
        {{ label('เข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์จัดการแค็ตตาล็อก', 'Sign in with catalog management access.') }}
        <NuxtLink :to="loginUrl">{{ label('เข้าสู่ระบบ', 'Sign in') }}</NuxtLink>
      </p>
      <p v-else-if="state === 'denied'" class="state-panel" role="alert">{{ label('บัญชีนี้ไม่มีสิทธิ์อ่านตัวอย่าง', 'Your account cannot read this preview.') }}</p>
      <p v-else-if="state === 'missing'" class="state-panel" role="status">{{ label('ไม่พบสินค้าในรายการตัวอย่าง', 'Product not found in this preview.') }}</p>
      <div v-else-if="state === 'error'" class="state-panel" role="alert">
        {{ label('อ่านข้อมูลไม่สำเร็จ', 'Could not load catalog data.') }}
        <button type="button" class="button-secondary" @click="load">{{ label('ลองอีกครั้ง', 'Retry') }}</button>
      </div>

      <template v-if="listing">
        <form class="preview-filter" role="search" @submit.prevent="submitSearch">
          <label>{{ label('ชื่อสินค้า', 'Product name') }}<input v-model="searchDraft" maxlength="120"></label>
          <label>{{ label('ประเภท', 'Product type') }}
            <select v-model="kindDraft">
              <option value="">{{ label('ทั้งหมด', 'All') }}</option>
              <option v-for="[code, thai, en] in kinds" :key="code" :value="code">{{ label(thai, en) }}</option>
            </select>
          </label>
          <button type="submit" class="button-primary">{{ label('ค้นหา', 'Search') }}</button>
        </form>
        <p class="preview-meta" role="status">{{ label('พบ', 'Products found') }} {{ listing.total }}</p>
        <div class="preview-grid">
          <article v-for="row in listing.data" :key="row.id" class="preview-card">
            <img v-if="image(row)" :src="image(row)" alt="" width="640" height="360" loading="lazy">
            <div v-else class="preview-image-empty">{{ label('ยังไม่มีภาพที่อนุญาต', 'No approved image') }}</div>
            <div class="preview-copy">
              <p class="preview-meta">{{ kindLabel(row.product_type) }} · {{ stateLabel(row.status) }}</p>
              <h2><NuxtLink :to="target({ ...listQuery, product: row.id })">{{ row.name }}</NuxtLink></h2>
              <p>{{ row.market.name }} · {{ row.variant_count }} {{ label('แพ็กเกจ', 'packages') }}</p>
              <p class="preview-meta">{{ categoryNames(row) || label('ยังไม่จัดหมวดหมู่', 'No catalog category') }}</p>
            </div>
          </article>
        </div>
      </template>

      <template v-if="detail">
        <article class="preview-card preview-copy">
          <p class="preview-meta">{{ kindLabel(detail.product.product_type) }} · {{ stateLabel(detail.product.status) }}</p>
          <h2>{{ detail.product.name }}</h2>
          <div v-if="approvedImages(detail.product).length" class="preview-gallery" :aria-label="label('ภาพสินค้าที่อนุญาต', 'Approved product images')">
            <figure v-for="(art, index) in approvedImages(detail.product)" :key="art.url">
              <img class="preview-detail-image" :src="art.url" :alt="art.alt || detail.product.name" width="640" height="360" :loading="index ? 'lazy' : 'eager'">
              <figcaption v-if="art.primary" class="preview-meta">{{ label('รูปหลัก', 'Primary image') }}</figcaption>
            </figure>
          </div>
          <p v-else class="preview-meta">{{ label('ยังไม่มีภาพที่อนุญาต', 'No approved image') }}</p>
          <p class="preview-description">{{ detail.product.description || label('ยังไม่มีรายละเอียด', 'No stored description') }}</p>
          <dl class="preview-data">
            <div><dt>{{ label('ตลาด', 'Market') }}</dt><dd>{{ detail.product.market.name }} · {{ detail.product.market.code }} · {{ detail.product.market.currency_code }} · {{ detail.product.market.active ? label('เปิด', 'Open') : label('ปิด', 'Closed') }}</dd></div>
            <div><dt>{{ label('หมวดหมู่', 'Categories') }}</dt><dd>{{ categoryNames(detail.product) || label('ยังไม่จัดหมวดหมู่', 'No catalog category') }}</dd></div>
            <div><dt>Development Preview</dt><dd>{{ label('เปิดให้ตรวจข้อมูลตามสิทธิ์', 'Available to authorized staff') }}</dd></div>
            <div><dt>Public Publication</dt><dd>{{ detail.publication.eligible ? label('ผ่านเกณฑ์เผยแพร่', 'Meets publication requirements') : label('ยังไม่ผ่านเกณฑ์เผยแพร่', 'Publication requirements unmet') }}</dd></div>
            <div><dt>Live Purchase</dt><dd>{{ label('ปิดการซื้อในตัวอย่าง', 'Purchases disabled in preview') }}</dd></div>
          </dl>
          <section v-if="!detail.publication.eligible && detail.publication.blockers.length" aria-labelledby="preview-blockers">
            <h3 id="preview-blockers">{{ label('เงื่อนไขที่ยังไม่ผ่าน', 'Outstanding publication requirements') }}</h3>
            <ul><li v-for="blocker in detail.publication.blockers" :key="blocker">{{ blockerLabel(blocker, locale) }}</li></ul>
          </section>
          <NuxtLink :to="resolvePath(`/admin/catalog/${detail.product.id}`)">{{ label('เปิดหน้าจัดการสินค้าและเกณฑ์เผยแพร่', 'Manage product and review publication requirements') }}</NuxtLink>
        </article>
        <article v-if="detail.product.product_type === 'game'" class="preview-card preview-copy">
          <h2>{{ label('ภูมิภาคและเซิร์ฟเวอร์', 'Region and servers') }}</h2>
          <p>{{ label('รหัสเกม', 'Game code') }} · {{ detail.product.game_code || label('ยังไม่ทราบ', 'Unknown') }}</p>
          <p>{{ label('ผู้จัดจำหน่าย', 'Publisher') }} · {{ detail.product.publisher || label('ยังไม่ทราบ', 'Unknown') }}</p>
          <p>{{ detail.product.region_policy ? stateLabel(detail.product.region_policy) : label('ยังไม่ทราบภูมิภาค', 'Region unknown') }}</p>
          <ul v-if="detail.product.servers.length">
            <li v-for="server in detail.product.servers" :key="server.region_code + ':' + server.server_code">
              {{ server.label }} · {{ server.region_code }} / {{ server.server_code }} · {{ server.verified_at ? label('เคยยืนยัน', 'Verified') : label('ยังไม่ยืนยัน', 'Unverified') }} · {{ server.active ? label('เปิดใช้งาน', 'Active') : label('ปิดใช้งาน', 'Inactive') }}
            </li>
          </ul>
          <p v-else>{{ label('ยังไม่มีเซิร์ฟเวอร์ที่บันทึกไว้', 'No stored servers') }}</p>
        </article>
        <h2>{{ label('แพ็กเกจ', 'Packages') }} ({{ detail.packages.total }})</h2>
        <p v-if="!detail.packages.data.length" role="status">{{ label('ไม่มีแพ็กเกจในหน้านี้', 'No packages on this page') }}</p>
        <div class="preview-grid">
          <article v-for="item in detail.packages.data" :key="item.id" class="preview-card preview-copy">
            <h3>{{ item.name }}</h3>
            <p>{{ stateLabel(item.status) }}</p>
            <dl class="preview-data">
              <div><dt>SKU</dt><dd>{{ item.sku || label('ยังไม่ทราบ', 'Unknown') }}</dd></div>
              <div><dt>{{ label('จำนวนในแค็ตตาล็อก', 'Catalog quantity') }}</dt><dd>{{ item.quantity }} {{ item.unit }}</dd></div>
              <div v-if="detail.product.product_type === 'game'"><dt>{{ label('จำนวนในเกม', 'In-game amount') }}</dt><dd>{{ gameAmount(item) }}</dd></div>
              <div v-if="detail.product.product_type === 'game'"><dt>{{ label('สกุลเงินในเกม', 'In-game currency') }}</dt><dd>{{ item.game_currency || label('ยังไม่ทราบ', 'Unknown') }}</dd></div>
              <div v-if="detail.product.product_type === 'game'"><dt>{{ label('ภูมิภาคแพ็กเกจ', 'Package region') }}</dt><dd>{{ item.region_code || label('ยังไม่ทราบ', 'Unknown') }}</dd></div>
              <div><dt>{{ label('ราคาขาย', 'Retail price') }}</dt><dd>{{ approvedPrice(item.price) }}</dd></div>
              <div><dt>{{ label('สต็อกที่บันทึก', 'Stored stock') }}</dt><dd>{{ item.stock_available ?? label('ยังไม่ทราบ', 'Unknown') }}</dd></div>
              <div><dt>{{ label('วิธีส่งมอบ', 'Fulfillment') }}</dt><dd>{{ stateLabel(item.fulfillment_mode) }}</dd></div>
            </dl>
            <details>
              <summary>{{ label('ข้อมูลต้นทางและต้นทุน', 'Source references and cost') }} ({{ item.source_count }})</summary>
              <p v-if="item.source_count > (item.sources?.length ?? 0)" class="preview-meta">{{ label('แสดง Mapping ต้นทาง 10 รายการแรก', 'Showing the first 10 source mappings') }}</p>
              <p v-if="!item.sources?.length">{{ label('ยังไม่มี Mapping ต้นทาง', 'No stored source mapping') }}</p>
              <section v-for="source in item.sources" :key="source.provider + ':' + source.product_id + ':' + source.variant_id">
                <p>{{ source.provider }} · {{ source.product_id }} / {{ source.variant_id }}</p>
                <p>{{ label('สถานะต้นทาง', 'Source availability') }} · {{ stateLabel(source.availability) }}</p>
                <p>{{ stateLabel(source.verification_state) }} · {{ source.active ? label('เปิด Mapping', 'Mapping active') : label('ปิด Mapping', 'Mapping inactive') }}</p>
                <p>{{ label('ภูมิภาค / ข้อมูลนำเข้า', 'Region / input match') }} · {{ stateLabel(source.region_match) }} / {{ stateLabel(source.input_match) }}</p>
                <p v-if="source.cost">{{ label('ต้นทุนที่บันทึก', 'Observed cost') }} · {{ source.cost.cost_numeric }} {{ source.cost.currency_code }} · {{ source.cost.pricing_basis }}</p>
                <p v-if="source.cost" class="preview-meta">{{ source.cost.observed_at }} · {{ label('ใช้ได้ถึง', 'Fresh until') }} {{ source.cost.fresh_until || '—' }}</p>
                <p v-else>{{ label('ไม่มีต้นทุนที่บันทึก', 'No stored cost') }}</p>
                <template v-if="source.input_requirements">
                  <p>{{ label('ข้อกำหนดต้นทาง', 'Source input contract') }} · {{ stateLabel(source.input_requirements.state) }}</p>
                  <ul><li v-for="field in source.input_requirements.fields" :key="field.name">{{ field.name }} · {{ stateLabel(field.requirement) }}</li></ul>
                </template>
                <p v-else class="preview-meta">{{ label('ยังไม่ทราบข้อกำหนดต้นทาง', 'Source input requirements unknown') }}</p>
              </section>
            </details>
            <h4>{{ label('ข้อมูลที่ต้องกรอก', 'Required inputs') }}</h4>
            <template v-if="item.input">
              <p class="preview-meta">{{ stateLabel(item.input.status) }} · v{{ item.input.version }}</p>
              <ul v-if="item.input.fields.length">
                <li v-for="field in item.input.fields" :key="field.field_key">
                  {{ field.label }} · {{ field.value_type }} · {{ field.required ? label('บังคับ', 'Required') : label('ไม่บังคับ', 'Optional') }}
                  <span v-if="field.sensitive"> · {{ label('ข้อมูลอ่อนไหว', 'Sensitive') }}</span>
                  <small v-if="field.validation?.min !== undefined || field.validation?.max !== undefined"> · {{ label('ขอบเขต', 'Limits') }} {{ field.validation?.min ?? '—' }}–{{ field.validation?.max ?? '—' }}</small>
                  <small v-if="field.validation?.pattern"> · {{ label('รูปแบบ', 'Pattern') }} {{ field.validation.pattern }}</small>
                  <small v-if="field.validation?.options?.length"> · {{ field.validation.options.join(', ') }}</small>
                </li>
              </ul>
              <p v-else>{{ label('ยังไม่มีช่องข้อมูลที่บันทึกไว้', 'No stored input fields') }}</p>
            </template>
            <p v-else>{{ label('ยังไม่ทราบข้อกำหนด', 'Requirements unknown') }}</p>
          </article>
        </div>
      </template>
      <nav v-if="resultPage && (lastPage > 1 || page > 1)" class="preview-links" :aria-label="label('เปลี่ยนหน้า', 'Pagination')">
        <NuxtLink v-if="page > 1" class="button-secondary" :to="pageUrl(page - 1)">{{ label('ก่อนหน้า', 'Previous') }}</NuxtLink>
        <span>{{ page }} / {{ lastPage }}</span>
        <NuxtLink v-if="page < lastPage" class="button-secondary" :to="pageUrl(page + 1)">{{ label('ถัดไป', 'Next') }}</NuxtLink>
      </nav>
    </section>
  </AdminWorkspace>
</template>

<style scoped>
.catalog-preview { display: grid; gap: 16px; min-width: 0; overflow-wrap: anywhere; }
.catalog-preview h1 { margin: 0; font-size: clamp(22px, 3vw, 32px); }
.catalog-preview h2, .catalog-preview h3, .catalog-preview h4, .catalog-preview p { margin: 0; }
.preview-filter, .preview-links { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; }
.preview-filter label { display: grid; gap: 3px; flex: 1 1 180px; min-width: 0; }
.preview-filter :is(input, select) { width: 100%; background: var(--surface); border: 1px solid var(--border); border-radius: 7px; padding: 7px 9px; }
.preview-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 228px), 1fr)); gap: 12px; }
.preview-card { min-width: 0; border: 1px solid var(--border); background: var(--surface); border-radius: 9px; overflow: hidden; }
.preview-card img, .preview-image-empty { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover; }
.preview-card .preview-detail-image { max-width: 480px; border-radius: 8px; }
.preview-gallery { display: flex; flex-wrap: wrap; gap: 8px; }
.preview-gallery figure { margin: 0; min-width: 0; flex: 1 1 180px; max-width: 480px; }
.preview-image-empty { display: grid; place-items: center; background: var(--surface-soft); color: var(--muted); }
.preview-copy { display: grid; align-content: start; gap: 8px; padding: 12px; }
.preview-copy a { color: var(--primary-text); text-decoration: underline; }
.preview-meta, .preview-data dt { color: var(--muted); font-size: .9rem; }
.preview-data { display: grid; gap: 6px; padding: 0; margin: 0; }
.preview-data dd { margin: 0; }
.preview-description { white-space: pre-wrap; }
</style>
