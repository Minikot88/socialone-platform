<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type Choice = { id: string; code: string; name: string }
type Options = {
  market: (Choice & { active: boolean }) | null
  brands: Choice[]; brand_count: number; units: Choice[]; unit_count: number; page_size: number
}
type DraftInput = {
  provider_product_id: string; source_fingerprint: string; market_id: string; platform_brand_id: string; unit_id: string
  service_kind: string; quantity_step: number; price_basis_quantity: number
}
type Receipt = { product_id: string; variant_id: string; mapping_id: string; status: 'draft' }
type Source = { id: string; fingerprint: string }
const props = defineProps<{ providerProductId: string; sourceFingerprint: string; sources?: Source[] }>()
const emit = defineEmits<{ refresh: []; denied: [status: number]; locked: [value: boolean] }>()
const { $api } = useNuxtApp()
const open = ref(false)
const options = ref<Options>()
const brandPage = ref(1)
const unitPage = ref(1)
const search = ref('')
const query = ref('')
const brand = ref('')
const unit = ref('')
const kind = ref('')
const step = ref<number>()
const basis = ref<number>()
const state = ref<'idle' | 'loading' | 'ready' | 'saving' | 'done' | 'denied' | 'error' | 'uncertain'>('idle')
const receipts = ref<Receipt[]>([])
let generation = 0
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function loadOptions() {
  const current = ++generation
  state.value = 'loading'
  options.value = undefined
  try {
    const params = new URLSearchParams({ brand_page: String(brandPage.value), unit_page: String(unitPage.value), q: query.value })
    const result = await $api.getJson<Options>(`v1/social/admin/stored-ads4u/options?${params}`, { cache: 'no-store' })
    if (current !== generation) return
    if (!Array.isArray(result.brands) || !Array.isArray(result.units) || result.page_size !== 50) throw new Error('Invalid options')
    options.value = result
    state.value = 'ready'
  } catch (cause) {
    if (current !== generation) return
    state.value = cause instanceof ApiRequestError && [401, 403].includes(cause.status) ? 'denied' : 'error'
    if (cause instanceof ApiRequestError && [401, 403].includes(cause.status)) emit('denied', cause.status)
  }
}
function show() {
  open.value = true
  emit('locked', true)
  void loadOptions()
}
function close() {
  if (state.value === 'saving' || state.value === 'uncertain' || state.value === 'done') return
  open.value = false
  emit('locked', false)
}
function findBrands() {
  query.value = search.value.trim()
  brandPage.value = 1
  brand.value = ''
  void loadOptions()
}
function turnPage(field: 'brand' | 'unit', delta: number) {
  if (!options.value) return
  const page = field === 'brand' ? brandPage : unitPage
  const count = field === 'brand' ? options.value.brand_count : options.value.unit_count
  const next = page.value + delta
  if (next < 1 || (next - 1) * 50 >= count) return
  page.value = next
  if (field === 'brand') brand.value = ''
  else unit.value = ''
  void loadOptions()
}
async function submit() {
  if (state.value !== 'ready' || !options.value?.market || !brand.value || !unit.value || !kind.value.trim() ||
    !Number.isInteger(step.value) || !Number.isInteger(basis.value) || !step.value || !basis.value) return
  const body: DraftInput = { provider_product_id: props.providerProductId, source_fingerprint: props.sourceFingerprint, market_id: options.value.market.id,
    platform_brand_id: brand.value, unit_id: unit.value, service_kind: kind.value.trim(),
    quantity_step: step.value, price_basis_quantity: basis.value }
  state.value = 'saving'
  try {
    const sources = props.sources
    const validReceipt = (result: Receipt) => result.status === 'draft' &&
      [result.product_id, result.variant_id, result.mapping_id].every(value => typeof value === 'string' && uuid.test(value))
    if (sources) {
      const items = sources.map(source => ({ ...body, provider_product_id: source.id, source_fingerprint: source.fingerprint }))
      const result = await $api.postJson<{ items: DraftInput[] }, { items: (Receipt & { provider_product_id: string })[] }>(
        'v1/social/admin/services/from-stored-ads4u-batch', { items })
      if (!Array.isArray(result.items) || result.items.length !== sources.length ||
        new Set(result.items.map(item => item.provider_product_id)).size !== sources.length ||
        !result.items.every(item => validReceipt(item) && sources.some(source => source.id === item.provider_product_id))) throw new Error('Invalid batch receipt')
      receipts.value = result.items
    } else {
      const result = await $api.postJson<DraftInput, Receipt>('v1/social/admin/services/from-stored-ads4u', body)
      if (!validReceipt(result)) throw new Error('Invalid receipt')
      receipts.value = [result]
    }
    state.value = 'done'
  } catch (cause) {
    state.value = cause instanceof ApiRequestError && [401, 403].includes(cause.status) ? 'denied' : 'uncertain'
    options.value = undefined
    if (cause instanceof ApiRequestError && [401, 403].includes(cause.status)) emit('denied', cause.status)
  }
}
onBeforeUnmount(() => { generation++ })
</script>

<template>
  <section class="stored-draft">
    <button v-if="!open" type="button" @click="show">เตรียม Draft จากข้อมูลที่จัดเก็บ</button>
    <template v-else>
      <p>สร้างเฉพาะ Draft และ mapping ที่ยังไม่เปิดใช้งาน ไม่มีการตั้งราคาหรือเผยแพร่</p>
      <p v-if="state === 'loading' || state === 'saving'" role="status">กำลังดำเนินการ</p>
      <p v-else-if="state === 'denied'" role="alert">ไม่มีสิทธิ์ดำเนินการ กรุณาตรวจสอบสิทธิ์ก่อนโหลดใหม่</p>
      <div v-else-if="state === 'uncertain'" role="alert">
        <p>ยังยืนยันผลไม่ได้ กรุณาโหลดรายการใหม่และตรวจสอบ Draft ก่อนดำเนินการต่อ</p>
        <button type="button" @click="emit('refresh')">โหลดรายการใหม่</button>
      </div>
      <div v-else-if="state === 'done' && receipts.length" role="status">
        <NuxtLink v-for="item in receipts" :key="item.product_id" :to="'/admin/catalog/' + item.product_id">เปิด Draft {{ item.product_id }}</NuxtLink>
        <button type="button" @click="emit('refresh')">โหลดรายการใหม่</button>
      </div>
      <div v-else-if="state === 'error'" role="alert">
        <p>โหลดตัวเลือกไม่สำเร็จ</p><button type="button" @click="loadOptions">ลองอีกครั้ง</button>
      </div>
      <form v-else-if="state === 'ready' && options" @submit.prevent="submit">
        <p v-if="!options.market">ยังไม่มีตลาด SOCIAL_SERVICES</p>
        <template v-else>
          <p>ตลาด {{ options.market.name }} ({{ options.market.active ? 'เปิดใช้งาน' : 'ยังไม่เปิดใช้งาน' }})</p>
          <label>ค้นหาแพลตฟอร์ม <input v-model="search" maxlength="120" @keydown.enter.prevent="findBrands"></label>
          <button type="button" @click="findBrands">ค้นหา</button>
          <label>แพลตฟอร์ม
            <select v-model="brand" required><option value="" disabled>เลือกแพลตฟอร์ม</option>
              <option v-for="item in options.brands" :key="item.id" :value="item.id">{{ item.name }} · {{ item.code }}</option>
            </select>
          </label>
          <div><button type="button" :disabled="brandPage <= 1" @click="turnPage('brand', -1)">ก่อนหน้า</button>
            <span>หน้า {{ brandPage }}</span>
            <button type="button" :disabled="brandPage * 50 >= options.brand_count" @click="turnPage('brand', 1)">ถัดไป</button></div>
          <label>หน่วย
            <select v-model="unit" required><option value="" disabled>เลือกหน่วย</option>
              <option v-for="item in options.units" :key="item.id" :value="item.id">{{ item.name }} · {{ item.code }}</option>
            </select>
          </label>
          <div><button type="button" :disabled="unitPage <= 1" @click="turnPage('unit', -1)">ก่อนหน้า</button>
            <span>หน้า {{ unitPage }}</span>
            <button type="button" :disabled="unitPage * 50 >= options.unit_count" @click="turnPage('unit', 1)">ถัดไป</button></div>
          <label>ประเภทบริการที่ตรวจสอบแล้ว <input v-model="kind" required maxlength="80"></label>
          <label>ขั้นจำนวน <input v-model.number="step" type="number" min="1" max="1000000000" required></label>
          <label>จำนวนฐานราคาขายที่เสนอ <input v-model.number="basis" type="number" min="1" max="1000000000" required></label>
          <p>ฐานนี้เป็นข้อเสนอภายใน ไม่ใช่หน่วยราคาของ Provider ที่ยืนยันแล้ว</p>
          <button type="submit">{{ sources ? 'สร้าง Draft ที่เลือกทั้งหมด' : 'สร้าง Draft' }}</button>
          <button type="button" @click="close">ยกเลิก</button>
        </template>
      </form>
    </template>
  </section>
</template>

<style scoped>
.stored-draft { display: grid; gap: 8px; margin-top: 12px; }
form, label { display: grid; gap: 6px; }
form { max-width: 520px; }
input, select, button { min-height: 36px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); }
button { cursor: pointer; }
button:disabled { opacity: .5; cursor: default; }
</style>
