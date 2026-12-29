<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import AdminWorkspace from '~/components/AdminWorkspace.vue'
import ProviderCatalogSyncStatus from '~/components/ProviderCatalogSyncStatus.vue'
import ProviderStoredCategories from '~/components/ProviderStoredCategories.vue'
import StoredAds4uDraftForm from '~/components/StoredAds4uDraftForm.vue'
import StoredSocialMappingReview from '~/components/StoredSocialMappingReview.vue'
import StoredProviderMappingActivation from '~/components/StoredProviderMappingActivation.vue'

const providers = ['rexzy', 'ads4u', 'byshop'] as const
const systems = ['game-topup', 'mobile-topup', 'cash-card'] as const
type Provider = typeof providers[number]
type System = typeof systems[number]
type Scalar = string | number | boolean | null
type CatalogMetadata = {
  description?: string | null; publisher?: string | null; region?: string | null; server?: string | null; zone?: string | null
  currency?: string | null; billing_unit?: string | null; warranty?: string | null; instructions?: string | null
  delivery_requirements?: string | null; terms?: string | null; source_endpoint?: string | null
}
const metadataFields = [
  ['description', 'รายละเอียด'], ['publisher', 'ผู้เผยแพร่'], ['region', 'ภูมิภาค'], ['server', 'เซิร์ฟเวอร์'],
  ['zone', 'โซน'], ['currency', 'สกุลเงินต้นทาง'], ['billing_unit', 'หน่วยคิดราคา'], ['warranty', 'การรับประกัน'],
  ['instructions', 'คำแนะนำ'], ['delivery_requirements', 'ข้อกำหนดการส่งมอบ'], ['terms', 'เงื่อนไข'],
  ['source_endpoint', 'แหล่งข้อมูลที่บันทึก'],
] as const satisfies ReadonlyArray<readonly [keyof CatalogMetadata, string]>
type Price = { cost_numeric: string | null; currency_code: string | null; pricing_basis: string | null; observed_at: string | null; fresh_until: string | null }
type CatalogLink = { mapping_id: string; product_id: string; variant_id: string; status: string; product_version: number; verification_state: string; region_match: string; input_match: string; active: boolean }
const compatible = (value: string) => ['exact', 'compatible'].includes(value)
type Variant = { external_variant_id: string; name: string; availability: string; prices: Price[]; catalog_links?: CatalogLink[]
  input_requirements?: { state: string; fields: Array<{ name: string; requirement: string }> } | null }
type Product = {
  id?: string; source_fingerprint?: string; variant_count?: number
  catalog_metadata?: CatalogMetadata | null
  external_product_id: string; name: string; sync_state: string; updated_at: string | null
  service_metadata?: {
    quantity_bounds_valid: boolean; refill: boolean | null; cancel: boolean | null
    rate: string | null; rate_currency: string | null; rate_unit: string | null
  } | null
  category: Scalar; service_type: Scalar; minimum: Scalar; maximum: Scalar
  category_suggestion?: { label: string; product_type: string | null; review_required: true } | null
  image_reference_state?: 'missing' | 'invalid' | 'unverified'
  refill_supported: Scalar; cancel_supported: Scalar; variants: Variant[]
}
type VariantPage = { product_id: string; data: Variant[]; total: number; page: number; pageSize: number }
type VariantPageState =
  | { kind: 'loading'; page: number }
  | { kind: 'error'; page: number }
  | { kind: 'ready'; result: VariantPage }
const variantPageSize = 25

type Preview = {
  provider: Provider; source: 'stored_read_only'; system?: System; preview_page: number
  preview_page_size: number; product_count: number; items: Product[]; data_written: false
}

const route = useRoute()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
if (import.meta.server) useResponseHeader('cache-control').value = 'private, no-store'
useSeoMeta({ robots: 'noindex, nofollow' })
const signIn = computed(() => localePath({
  path: '/auth/login', query: { returnTo: localePath({ path: '/admin/provider-products', query: route.query }) },
}))
const accessCopy = computed(() => locale.value === 'en' ? {
  unauthorized: 'Sign in to browse stored provider data.', forbidden: 'Your account cannot read provider data.',
  error: 'Could not load stored provider data.', signIn: 'Sign in',
} : {
  unauthorized: 'เข้าสู่ระบบเพื่อดูข้อมูล Provider', forbidden: 'บัญชีนี้ไม่มีสิทธิ์ดูข้อมูล Provider',
  error: 'โหลดข้อมูล Provider ไม่สำเร็จ', signIn: 'เข้าสู่ระบบ',
})
const provider = computed<Provider>(() => providers.find(value => value === route.query.provider) ?? 'rexzy')
const system = computed<System>(() => systems.find(value => value === route.query.system) ?? 'game-topup')
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isSafeInteger(value) && value >= 1 && value <= 1_000_000 ? value : 1
})
const pageSize = 10
const search = computed(() => typeof route.query.q === 'string' ? route.query.q.trim().slice(0, 120) : '')
const searchDraft = ref(search.value)
const category = computed(() => provider.value !== 'rexzy' && typeof route.query.category === 'string'
  && route.query.category.trim() && route.query.category.length <= 240 ? route.query.category : '')
function canFilterCategory(value: Scalar): value is string {
  return provider.value !== 'rexzy' && typeof value === 'string' && !!value.trim() && value.length <= 240 && value !== category.value
}
watch(search, value => { searchDraft.value = value })
const preview = ref<Preview>()
type SelectedSource = { id: string; fingerprint: string; name: string }
const selected = ref<SelectedSource[]>([])
const batchLocked = ref(false)
function sourceSelected(id?: string) { return selected.value.some(source => source.id === id) }
function canStage(item: Product) {
  return provider.value === 'ads4u' && !!item.id && !!item.source_fingerprint && ['staged', 'validated'].includes(item.sync_state)
    && item.service_metadata?.quantity_bounds_valid === true && item.service_metadata.refill !== null
    && item.service_metadata.cancel !== null && !item.variants.some(v => v.catalog_links?.length)
}
function toggleSource(item: Product) {
  if (batchLocked.value || !canStage(item) || !item.id || !item.source_fingerprint) return
  const index = selected.value.findIndex(source => source.id === item.id)
  if (index >= 0) selected.value.splice(index, 1)
  else if (selected.value.length < 10) selected.value.push({ id: item.id, fingerprint: item.source_fingerprint, name: item.name })
}
const state = ref<'loading' | 'ready' | 'error' | 'unauthorized' | 'forbidden'>('loading')
const variantPages = reactive<Record<string, VariantPageState>>({})
const variantRequests = new Map<string, AbortController>()
function clearVariantPages() {
  for (const request of variantRequests.values()) request.abort()
  variantRequests.clear()
  for (const id of Object.keys(variantPages)) delete variantPages[id]
}
function variantCount(item: Product) {
  return provider.value === 'rexzy' ? item.variant_count ?? 0 : item.variants.length
}
function variantRows(item: Product): Variant[] {
  if (provider.value !== 'rexzy') return item.variants
  const page = item.id ? variantPages[item.id] : undefined
  return page?.kind === 'ready' ? page.result.data : []
}
async function loadVariants(id: string, page: number) {
  if (provider.value !== 'rexzy' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(id)
    || !Number.isSafeInteger(page) || page < 1) return
  variantRequests.get(id)?.abort()
  const request = new AbortController()
  variantRequests.set(id, request)
  variantPages[id] = { kind: 'loading', page }
  try {
    const result = await $api.getJson<VariantPage>(
      `v1/admin/providers/rexzy/catalog-preview/${encodeURIComponent(id)}/variants?page=${page}&pageSize=${variantPageSize}`,
      { cache: 'no-store', signal: request.signal },
    )
    if (request.signal.aborted || variantRequests.get(id) !== request) return
    if (!result || result.product_id !== id || result.page !== page || result.pageSize !== variantPageSize
      || !Number.isSafeInteger(result.total) || result.total < 0 || !Array.isArray(result.data)
      || result.data.length > variantPageSize || !result.data.every(row => row && typeof row.external_variant_id === 'string'
        && Array.isArray(row.prices))) throw new Error('Unexpected variant page')
    variantPages[id] = { kind: 'ready', result }
  } catch (cause) {
    if (request.signal.aborted || variantRequests.get(id) !== request) return
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      denyPreview(cause.status)
    } else variantPages[id] = { kind: 'error', page }
  } finally {
    if (variantRequests.get(id) === request) variantRequests.delete(id)
  }
}
function toggleVariants(event: Event, item: Product) {
  if (provider.value !== 'rexzy' || !item.id || !variantCount(item)) return
  const id = item.id
  if ((event.target as HTMLDetailsElement).open) {
    if (!variantPages[id]) void loadVariants(id, 1)
  } else if (variantRequests.has(id)) {
    variantRequests.get(id)?.abort()
    variantRequests.delete(id)
    delete variantPages[id]
  }
}
function readyVariantPage(id: string) {
  const current = variantPages[id]
  return current?.kind === 'ready' ? current.result : undefined
}
function retryVariants(id: string) {
  const current = variantPages[id]
  if (current?.kind === 'error') void loadVariants(id, current.page)
}
function changeVariantPage(id: string, page: number) {
  const current = variantPages[id]
  if (current?.kind !== 'ready' || page < 1 || page > Math.max(1, Math.ceil(current.result.total / variantPageSize))) return
  void loadVariants(id, page)
}
let requestId = 0
let controller: AbortController | undefined
function denyPreview(status: number) {
  requestId++
  controller?.abort()
  clearVariantPages()
  preview.value = undefined
  selected.value = []
  batchLocked.value = false
  state.value = status === 401 ? 'unauthorized' : 'forbidden'
}
const pages = computed(() => Math.max(1, Math.ceil((preview.value?.product_count ?? 0) / pageSize)))
const systemLabels: Record<System, string> = { 'game-topup': 'เติมเกม', 'mobile-topup': 'เติมเงินมือถือ', 'cash-card': 'บัตรเติมเงิน' }

function display(value: Scalar | undefined) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'ใช่' : 'ไม่'
  return String(value)
}
function metadataText(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, 4000) : 'ยังไม่มีข้อมูลที่ยืนยัน'
}

async function loadPreview() {
  const id = ++requestId
  controller?.abort()
  clearVariantPages()
  controller = new AbortController()
  preview.value = undefined
  selected.value = []
  batchLocked.value = false
  state.value = 'loading'
  const query = new URLSearchParams({ page: String(page.value), pageSize: String(pageSize) })
  if (search.value) query.set('q', search.value)
  if (category.value) query.set('category', category.value)
  if (provider.value === 'rexzy') { query.set('system', system.value); query.set('compact', 'true') }
  try {
    const result = await $api.getJson<Preview>(`v1/admin/providers/${provider.value}/catalog-preview?${query}`, { cache: 'no-store', signal: controller.signal })
    if (id !== requestId) return
    if (result.provider !== provider.value || result.source !== 'stored_read_only' || result.data_written !== false || !Array.isArray(result.items)) throw new Error('Unexpected preview')
    preview.value = result
    state.value = 'ready'
  } catch (cause) {
    if (id !== requestId) return
    state.value = cause instanceof ApiRequestError && cause.status === 401 ? 'unauthorized'
      : cause instanceof ApiRequestError && cause.status === 403 ? 'forbidden' : 'error'
  }
}

function changeSelection(event: Event, field: 'provider' | 'system') {
  const value = (event.target as HTMLSelectElement).value
  const selectedProvider = field === 'provider' && providers.some(item => item === value) ? value : provider.value
  const selectedSystem = field === 'system' && systems.some(item => item === value) ? value : system.value
  return navigateTo({ path: route.path, query: { provider: selectedProvider, ...(selectedProvider === 'rexzy' ? { system: selectedSystem } : {}) } })
}

function browse(next: number, q: string, label: string) {
  return navigateTo({ path: route.path, query: {
    provider: provider.value, ...(provider.value === 'rexzy' ? { system: system.value } : {}),
    ...(q ? { q } : {}), ...(label ? { category: label } : {}), page: String(next),
  } })
}
function changePage(next: number) {
  if (next < 1 || next > pages.value) return
  return browse(next, search.value, category.value)
}

function submitSearch() {
  const q = searchDraft.value.trim().slice(0, 120)
  return browse(1, q, category.value)
}

onMounted(() => {
  watch([provider, system, page, search, category], () => { void loadPreview() }, { immediate: true })
})
onBeforeUnmount(() => { requestId++; controller?.abort(); clearVariantPages() })
</script>

<template>
  <AdminWorkspace>
    <main class="provider-preview">
      <header class="admin-heading">
        <h1>ข้อมูล Provider ที่นำเข้า</h1>
        <p>ตรวจสอบแค็ตตาล็อกที่จัดเก็บไว้ในฐานข้อมูล</p>
      </header>
      <section class="preview-panel" aria-label="ตัวเลือกแค็ตตาล็อก">
        <label>Provider
          <select aria-label="Provider" :value="provider" @change="changeSelection($event, 'provider')">
            <option v-for="item in providers" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>
        <label v-if="provider === 'rexzy'">ระบบ
          <select aria-label="ระบบ" :value="system" @change="changeSelection($event, 'system')">
            <option v-for="item in systems" :key="item" :value="item">{{ systemLabels[item] }}</option>
          </select>
        </label>
        <button type="button" :disabled="state === 'loading'" @click="loadPreview">โหลดข้อมูลใหม่</button>
      </section>
      <form class="preview-panel" role="search" @submit.prevent="submitSearch">
        <label>ค้นหาชื่อหรือรหัส Provider
          <input v-model="searchDraft" type="search" maxlength="120" placeholder="ชื่อหรือรหัสสินค้า">
        </label>
        <button type="submit">ค้นหา</button>
      </form>
      <p v-if="state === 'loading'" role="status">กำลังโหลดข้อมูลที่จัดเก็บไว้</p>
      <section v-else-if="state !== 'ready'" class="preview-panel" role="alert">
        <p>{{ accessCopy[state] }}</p>
        <NuxtLink v-if="state === 'unauthorized'" :to="signIn">{{ accessCopy.signIn }}</NuxtLink>
      </section>
      <template v-else-if="preview">
        <ProviderCatalogSyncStatus :provider="provider" @denied="denyPreview" />
        <section class="preview-panel" aria-label="ข้อมูลแหล่งที่มา">
          <span>แหล่งข้อมูล {{ preview.source }}</span>
          <span>Provider {{ preview.provider }}</span>
          <span v-if="preview.system">{{ systemLabels[preview.system] }}</span>
          <span>ทั้งหมด {{ preview.product_count }} รายการ</span>
          <span>การโหลดรายการเป็นการอ่านข้อมูลเท่านั้น</span>
          <NuxtLink to="/admin/catalog-categories">จัดการหมวดหมู่หน้าร้าน</NuxtLink>
          <ProviderStoredCategories v-if="provider !== 'rexzy'" :key="provider" :provider="provider" :selected="category"
            @select="browse(1, search, $event)" @denied="denyPreview" />
          <button v-if="category" type="button" class="category-filter" @click="browse(1, search, '')">ล้างตัวกรองหมวดต้นทาง · {{ category }}</button>
        </section>
        <p v-if="!preview.items.length" role="status">ไม่พบข้อมูลแค็ตตาล็อกในหน้านี้</p>
        <section v-if="provider === 'ads4u' && selected.length" class="preview-panel">
          <h2>รายการที่เลือกสำหรับ Draft ({{ selected.length }})</h2>
          <ul><li v-for="source in selected" :key="source.id">{{ source.name }}</li></ul>
          <p>เลือกข้อมูลร่วมเฉพาะเมื่อแพลตฟอร์ม หน่วย และเงื่อนไขตรงกับทุกรายการ</p>
          <StoredAds4uDraftForm v-if="selected.length >= 2" :provider-product-id="selected[0]!.id"
            :source-fingerprint="selected[0]!.fingerprint" :sources="selected"
            @locked="batchLocked = $event" @refresh="loadPreview" @denied="denyPreview" />
        </section>
        <article v-for="item in preview.items" :key="item.external_product_id" class="preview-product">
          <h2>{{ item.name }}</h2>
          <label v-if="canStage(item)">
            <input type="checkbox" :checked="sourceSelected(item.id)"
              :disabled="batchLocked || (selected.length >= 10 && !sourceSelected(item.id))"
              @change="toggleSource(item)"> เลือกสร้าง Draft แบบกลุ่ม
          </label>
          <dl>
            <div><dt>รหัสสินค้า</dt><dd>{{ item.external_product_id }}</dd></div>
            <div><dt>สถานะ Sync</dt><dd>{{ item.sync_state }}</dd></div>
            <div v-if="provider === 'rexzy'"><dt>ภาพต้นทาง</dt><dd>{{ item.image_reference_state === 'unverified' ? 'มี URL ที่บันทึกไว้ · ยังไม่ยืนยันสิทธิ์' : item.image_reference_state === 'invalid' ? 'URL ไม่ผ่านรูปแบบที่รองรับ' : 'ไม่มี URL ที่บันทึกไว้' }}</dd></div>
            <div><dt>แก้ไขเมื่อ</dt><dd>{{ display(item.updated_at) }}</dd></div>
            <div>
              <dt>หมวดต้นทางที่เสนอให้ตรวจสอบ</dt>
              <dd>{{ display(item.category_suggestion?.label ?? item.category) }}</dd>
              <dd v-if="canFilterCategory(item.category)"><button type="button" @click="browse(1, search, String(item.category))">กรองหมวดต้นทางนี้</button></dd>
            </div>
            <div><dt>ประเภทบริการ</dt><dd>{{ display(item.service_type) }}</dd></div>
            <template v-if="provider === 'ads4u'">
              <div><dt>อัตราต้นทางที่บันทึก</dt><dd>{{ display(item.service_metadata?.rate) }}</dd></div>
              <div><dt>สกุลเงินอัตราต้นทาง</dt><dd>{{ item.service_metadata?.rate_currency ?? 'ยังไม่ยืนยัน' }}</dd></div>
              <div><dt>หน่วยอัตราต้นทาง</dt><dd>{{ item.service_metadata?.rate_unit ?? 'ยังไม่ยืนยัน' }}</dd></div>
            </template>
            <div><dt>ขั้นต่ำ / สูงสุด</dt><dd>{{ display(item.minimum) }} / {{ display(item.maximum) }}</dd></div>
            <div><dt>เติมซ้ำ</dt><dd>{{ display(item.refill_supported) }}</dd></div>
            <div><dt>ยกเลิก</dt><dd>{{ display(item.cancel_supported) }}</dd></div>
          </dl>
          <details class="stored-metadata">
            <summary>รายละเอียดต้นทางที่จัดเก็บ</summary>
            <dl>
              <div v-for="[key, label] in metadataFields" :key="key">
                <dt>{{ label }}</dt><dd>{{ metadataText(item.catalog_metadata?.[key]) }}</dd>
              </div>
            </dl>
          </details>
          <details @toggle="toggleVariants($event, item)">
            <summary>แพ็กเกจและราคา ({{ variantCount(item) }})</summary>
            <template v-if="provider === 'rexzy' && item.id">
              <p v-if="variantPages[item.id]?.kind === 'loading'" role="status">กำลังโหลดแพ็กเกจ…</p>
              <div v-else-if="variantPages[item.id]?.kind === 'error'" role="alert">
                โหลดแพ็กเกจไม่สำเร็จ
                <button type="button" @click="retryVariants(item.id!)">ลองอีกครั้ง</button>
              </div>
            </template>
            <p v-if="!variantCount(item)">ไม่มีแพ็กเกจ</p>
            <section v-for="variant in variantRows(item)" :key="variant.external_variant_id" class="preview-variant">
              <h3>{{ variant.name }} · {{ variant.external_variant_id }}</h3>
              <p>สถานะ {{ variant.availability }}</p>
              <template v-if="provider === 'rexzy'">
                <p v-if="!variant.input_requirements">ยังไม่ทราบข้อกำหนดช่องข้อมูลสำหรับแพ็กเกจนี้</p>
                <p v-else-if="variant.input_requirements.state === 'verified_no_extra_fields'">สัญญาต้นทางที่บันทึกไว้ไม่มีช่องข้อมูลเพิ่มเติม</p>
                <ul v-else>
                  <li v-for="field in variant.input_requirements.fields" :key="field.name">
                    {{ field.name }} · {{ field.requirement === 'required' ? 'บังคับตามสัญญาที่บันทึกไว้' : 'ยังไม่ยืนยันสำหรับสินค้านี้' }}
                  </li>
                </ul>
              </template>
              <p v-if="!variant.prices.length">ไม่มีราคาที่จัดเก็บไว้</p>
              <ul v-else>
                <li v-for="(price, index) in variant.prices" :key="index">
                  {{ display(price.cost_numeric) }} {{ display(price.currency_code) }} · {{ display(price.pricing_basis) }}
                  <small>สังเกตเมื่อ {{ display(price.observed_at) }} · ใช้ได้ถึง {{ display(price.fresh_until) }}</small>
                </li>
              </ul>
              <div v-for="link in variant.catalog_links ?? []" :key="link.variant_id">
                <p>
                  <NuxtLink :to="'/admin/catalog/' + link.product_id">Catalog · {{ link.status }}</NuxtLink>
                  · {{ link.verification_state }} · {{ link.active ? 'เปิด mapping' : 'ปิด mapping' }}</p>
                <StoredSocialMappingReview v-if="link.status === 'draft' && link.verification_state === 'pending' && !link.active"
                  :mapping-id="link.mapping_id" :provider="provider" :product-version="link.product_version" @refresh="loadPreview" @denied="denyPreview" />
                <StoredProviderMappingActivation v-if="link.status === 'draft' && link.verification_state === 'verified'
                  && compatible(link.region_match) && compatible(link.input_match)"
                  :mapping-id="link.mapping_id" :provider="provider" :active="link.active" :product-version="link.product_version" @refresh="loadPreview" @denied="denyPreview" />
              </div>
            </section>
            <nav v-if="provider === 'rexzy' && item.id && variantPages[item.id]?.kind === 'ready'"
              class="preview-pagination" aria-label="หน้าแพ็กเกจ">
              <button type="button" :disabled="(readyVariantPage(item.id)?.page ?? 1) <= 1"
                @click="changeVariantPage(item.id!, (readyVariantPage(item.id!)?.page ?? 1) - 1)">ก่อนหน้า</button>
              <span>หน้า {{ (readyVariantPage(item.id)?.page ?? 1) }} / {{ Math.max(1, Math.ceil((readyVariantPage(item.id)?.total ?? 0) / variantPageSize)) }}</span>
              <button type="button" :disabled="(readyVariantPage(item.id)?.page ?? 1) * variantPageSize >= (readyVariantPage(item.id)?.total ?? 0)"
                @click="changeVariantPage(item.id!, (readyVariantPage(item.id!)?.page ?? 1) + 1)">ถัดไป</button>
            </nav>
            <p v-else-if="provider === 'rexzy' && !item.id && variantCount(item)" role="status">ไม่พบรหัสสำหรับโหลดแพ็กเกจ</p>
          </details>
          <StoredAds4uDraftForm
            v-if="!batchLocked && canStage(item) && item.id && item.source_fingerprint"
            :key="item.id + item.source_fingerprint" :provider-product-id="item.id" :source-fingerprint="item.source_fingerprint" @refresh="loadPreview" @denied="denyPreview"
          />
        </article>
        <nav class="preview-pagination" aria-label="หน้าข้อมูล Provider">
          <button type="button" :disabled="page <= 1" @click="changePage(page - 1)">ก่อนหน้า</button>
          <span>หน้า {{ preview.preview_page }} / {{ pages }}</span>
          <button type="button" :disabled="page >= pages" @click="changePage(page + 1)">ถัดไป</button>
        </nav>
      </template>
    </main>
  </AdminWorkspace>
</template>

<style scoped>
.provider-preview { display: grid; gap: 14px; min-width: 0; }
.admin-heading h1, .admin-heading p, .preview-product h2, .preview-variant h3 { margin: 0; }
.admin-heading p, dt, .preview-variant small { color: var(--muted); }
.preview-panel, .preview-product { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); padding: 16px; }
.preview-panel, .preview-pagination { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; }
.preview-panel label { display: grid; gap: 5px; min-width: 150px; }
select, button { min-height: 36px; border: 1px solid var(--border); border-radius: 7px; padding: 6px 12px; background: var(--surface); color: var(--text); }
button:not(:disabled), summary { cursor: pointer; }
button:disabled { opacity: .5; }
.preview-product dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.stored-metadata { margin: 10px 0; }
.stored-metadata dd { white-space: pre-wrap; }
dd { margin: 0; overflow-wrap: anywhere; }
.category-filter { max-width: 100%; overflow-wrap: anywhere; }
.preview-variant { border-top: 1px solid var(--border); margin-top: 10px; padding-top: 10px; }
.preview-variant small { display: block; }
.preview-pagination { align-items: center; }
@media (max-width: 480px) { .preview-panel label { width: 100%; } }
</style>
