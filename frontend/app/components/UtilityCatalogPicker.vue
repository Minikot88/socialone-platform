<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import StoreIcon from "~/components/StoreIcon.vue"
import { useCatalogAvailability } from "~/composables/useCatalogAvailability"
import { productArtwork, type ProductArtworkSource } from '~/utils/product-artwork'
const formatMinorUnits = useCurrencyPrecision()
type Product = ProductArtworkSource & { id: string; name: string; description?: string | null }
type Price = { currency_code: string; retail_minor: string }
type Variant = { id: string; name: string; fromCatalogPricesVariantId?: Price[] }
type Detail = Product & { fromCatalogProductVariantsProductId?: Variant[] }
const props = defineProps<{ kind: 'mobile' | 'prepaid'; rows: Product[]; showResults?: boolean }>()
const { $api } = useNuxtApp()
const selected = ref('')
const variant = ref('')
watch(() => props.rows, rows => {
  if (!rows.some(row => row.id === selected.value)) selected.value = rows[0]?.id ?? ''
}, { immediate: true })
const endpoint = computed(() => props.kind === 'mobile'
  ? 'v1/digital/mobile/products/' + encodeURIComponent(selected.value)
  : 'v1/digital/prepaid/cards/' + encodeURIComponent(selected.value))
const { data, status, error, refresh } = await useAsyncData<Detail>(
  () => 'utility-picker:' + endpoint.value,
  () => selected.value ? $api.getJson<Detail>(endpoint.value) : Promise.resolve({ id: '', name: '' }),
)
watch(selected, () => { variant.value = '' })
const variants = computed(() => props.showResults !== false && data.value?.id === selected.value ? data.value.fromCatalogProductVariantsProductId ?? [] : [])
watch(variants, rows => {
  if (!rows.some(row => row.id === variant.value)) variant.value = rows[0]?.id ?? ''
}, { immediate: true })
function mark(name: string) {
  const known: Array<[RegExp, string]> = [
    [/ดีแทค|dtac/i, 'dtac'], [/ทรูมูฟ|true move/i, 'True'], [/เอไอเอส|\bAIS\b/i, 'AIS'],
    [/my by nt/i, 'my'], [/ทรูมันนี่|truemoney/i, 'TrueMoney'], [/battle\.net/i, 'Battle.net'],
    [/line/i, 'LINE'], [/playstation/i, 'PS'], [/razer/i, 'Razer'], [/riot/i, 'Riot'],
    [/roblox/i, 'Roblox'], [/starbucks/i, 'Starbucks'], [/steam/i, 'Steam'],
  ]
  return known.find(([pattern]) => pattern.test(name))?.[1] ?? name.trim().slice(0, 2).toUpperCase()
}
const selectedProduct = computed(() => props.showResults !== false ? props.rows.find(row => row.id === selected.value) : undefined)
const selectedVariant = computed(() => variants.value.find(row => row.id === variant.value))
function price(row?: Variant) {
  const value = row?.fromCatalogPricesVariantId?.[0]
  return value ? formatMinorUnits(value.retail_minor, value.currency_code) : '—'
}
type Field = { field_key: string; label: string; required: boolean; sensitive?: boolean; value_type: string; validation?: { options?: string[] } }
type Check = { valid: boolean; errors?: Record<string, string> }
const variantPath = computed(() => 'v1/digital/variants/' + encodeURIComponent(variant.value))
const { data: requirements, status: reqStatus, error: reqError, refresh: retryFields } = await useAsyncData<{ fields: Field[] }>(
  () => 'utility-picker-fields:' + variant.value,
  () => variant.value ? $api.getJson<{ fields: Field[] }>(variantPath.value + '/input-requirements') : Promise.resolve({ fields: [] }),
)
const fields = computed(() => requirements.value?.fields ?? [])
const values = ref<Record<string, string | number | boolean>>({})
const check = ref<Check | null>(null)
const quote = ref<Price | null>(null)
const failure = ref('')
const busy = ref(false)
const ready = ref(false)
onMounted(() => { ready.value = true })
function clearReview() {
  check.value = null
  quote.value = null
  failure.value = ''
}
watch(variant, () => { values.value = {}; clearReview() })
async function review() {
  const currency = selectedVariant.value?.fromCatalogPricesVariantId?.[0]?.currency_code
  if (!ready.value || !catalogAvailable.value || busy.value || !variant.value || !currency || reqStatus.value !== 'success') return
  const target = variantPath.value
  const payload = Object.fromEntries(fields.value
    .filter(field => field.value_type === 'boolean' || values.value[field.field_key] !== undefined)
    .map(field => [field.field_key, values.value[field.field_key] ?? false]))
  clearReview()
  busy.value = true
  try {
    const result = await $api.postJson<typeof payload, Check>(target + '/input-validation', payload)
    if (target !== variantPath.value) return
    check.value = result
    if (result.valid) {
      const resultPrice = await $api.postJson<{ currency_code: string }, Price>(target + '/price-preview', { currency_code: currency })
      if (target === variantPath.value) quote.value = resultPrice
    }
  } catch {
    if (target === variantPath.value) failure.value = 'ตรวจสอบข้อมูลหรือราคาไม่สำเร็จ'
  } finally { busy.value = false }
}
const { available: catalogAvailable, message: availabilityMessage, canRetry: canRetryAvailability, retry: retryAvailability } = useCatalogAvailability(() => selectedVariant.value?.id ?? "")
const { locale: availabilityLocale } = useI18n()
const useEnglishAvailability = computed(() => availabilityLocale.value === 'en')
</script>

<template>
  <div class="utility-picker">
    <section class="picker-panel">
      <div class="picker-heading"><h2>{{ kind === 'mobile' ? 'เลือกบริการ / เครือข่าย' : 'เลือกประเภทบัตร' }}</h2><span>{{ rows.length }} รายการ</span><div class="picker-search"><slot name="search" :ready="ready" /></div></div>
      <div v-if="rows.length && showResults !== false" class="picker-options" :class="{ 'picker-prepaid': kind === 'prepaid' }">
        <label v-for="row in rows" :key="row.id" class="picker-option" :class="{ selected: selected === row.id }">
          <input v-model="selected" type="radio" :name="'utility-' + kind" :value="row.id">
          <span class="picker-mark" aria-hidden="true"><img v-if="productArtwork(row)" :src="productArtwork(row)" alt=""><template v-else>{{ mark(row.name) }}</template></span><strong>{{ row.name }}</strong>
        </label>
      </div>
      <div v-if="!rows.length && showResults !== false" class="picker-empty">
        <StoreIcon :name="kind === 'mobile' ? 'phone' : 'card'" />
        <slot name="state" />
      </div>
      <slot v-else name="state" />
    </section>
    <div class="picker-layout">
      <div class="picker-main">
        <section v-if="kind === 'mobile'" class="picker-panel">
          <h2>หมายเลขมือถือ</h2>
          <template v-if="!variant">
            <p role="status">เลือกแพ็กเกจที่เปิดให้บริการเพื่อดูข้อมูลที่ต้องกรอก</p>
            <label class="picker-field">หมายเลขมือถือ
              <input type="tel" placeholder="0XXXXXXXXX" disabled>
              <small>กรอกหมายเลข 10 หลักและตรวจสอบเครือข่ายก่อนสั่งซื้อ</small>
            </label>
          </template>
          <p v-else-if="reqStatus === 'pending'" role="status">กำลังโหลดข้อกำหนด…</p>
          <p v-else-if="reqError" role="alert">โหลดข้อกำหนดไม่สำเร็จ <button type="button" class="button-secondary" @click="retryFields()">ลองอีกครั้ง</button></p>
          <div v-else>
            <label v-for="field in fields" :key="field.field_key" class="picker-field">
              {{ field.label }}
              <select v-if="field.value_type === 'select'" v-model="values[field.field_key]" :form="'utility-review-' + kind" :required="field.required" @change="clearReview">
                <option value="">เลือก</option>
                <option v-for="option in field.validation?.options ?? []" :key="option" :value="option">{{ option }}</option>
              </select>
              <input v-else-if="field.value_type === 'boolean'" v-model="values[field.field_key]" type="checkbox" :form="'utility-review-' + kind" @change="clearReview">
              <input v-else-if="field.sensitive && ['integer', 'decimal'].includes(field.value_type)" v-model.number="values[field.field_key]" type="password" :inputmode="field.value_type === 'decimal' ? 'decimal' : 'numeric'" autocomplete="off" :required="field.required" :form="'utility-review-' + kind" @input="clearReview">
              <input v-else v-model="values[field.field_key]" :form="'utility-review-' + kind" :required="field.required"
                :type="field.sensitive ? 'password' : field.field_key === 'mobile_number' ? 'tel' : ['integer', 'decimal'].includes(field.value_type) ? 'number' : 'text'" :autocomplete="field.sensitive ? 'off' : undefined"
                :step="field.value_type === 'decimal' ? 'any' : undefined" @input="clearReview">
            </label>
          </div>
        </section>
        <section class="picker-panel">
          <h2>{{ kind === 'mobile' ? 'เลือกแพ็กเกจ' : 'เลือกมูลค่าบัตร' }}</h2>
          <p v-if="status === 'pending'" role="status">กำลังโหลดแพ็กเกจ…</p>
          <div v-else-if="error" role="alert">โหลดแพ็กเกจไม่สำเร็จ <button type="button" class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div>
          <template v-else-if="!variants.length">
            <p role="status">ยังไม่มีแพ็กเกจที่เผยแพร่</p>
          </template>
          <template v-else>
            <div class="picker-product"><span class="picker-mark" aria-hidden="true"><img v-if="productArtwork(selectedProduct)" :src="productArtwork(selectedProduct)" alt=""><template v-else>{{ mark(selectedProduct?.name ?? '') }}</template></span>{{ selectedProduct?.name }}</div>
            <div class="picker-variants">
              <label v-for="row in variants" :key="row.id" class="picker-variant" :class="{ selected: variant === row.id }">
                <input v-model="variant" type="radio" :name="'variant-' + kind" :value="row.id">
                <small>{{ kind === 'mobile' ? 'แพ็กเกจ' : 'มูลค่าบัตร' }}</small><strong>{{ row.name }}</strong><span><small>ราคาขาย</small>{{ price(row) }}</span>
              </label>
            </div>
          </template>
        </section>
      </div>
      <aside class="picker-panel picker-summary">
        <h2>สรุปรายการ</h2>
        <div class="picker-product"><span class="picker-mark" aria-hidden="true"><template v-if="selectedProduct"><img v-if="productArtwork(selectedProduct)" :src="productArtwork(selectedProduct)" alt=""><template v-else>{{ mark(selectedProduct.name) }}</template></template></span><div>{{ selectedProduct?.name || 'ยังไม่ได้เลือกแพ็กเกจ' }}<small>{{ selectedVariant?.name }}</small></div></div>
        <dl class="picker-summary-details">
          <dt v-if="kind === 'mobile'">หมายเลขมือถือ</dt><dd v-if="kind === 'mobile'">—</dd>
          <dt>มูลค่า</dt><dd>{{ price(selectedVariant) }}</dd>
        </dl>
        <p class="picker-total">ยอดชำระ <strong>{{ price(selectedVariant) }}</strong></p>
        <form :id="'utility-review-' + kind" @submit.prevent="review">
          <template v-if="kind === 'prepaid' && fields.length">
            <label v-for="field in fields" :key="field.field_key" class="picker-field">
              {{ field.label }}
              <select v-if="field.value_type === 'select'" v-model="values[field.field_key]" :required="field.required" @change="clearReview">
                <option value="">เลือก</option>
                <option v-for="option in field.validation?.options ?? []" :key="option" :value="option">{{ option }}</option>
              </select>
              <input v-else-if="field.value_type === 'boolean'" v-model="values[field.field_key]" type="checkbox" @change="clearReview">
              <input v-else-if="field.sensitive && ['integer', 'decimal'].includes(field.value_type)" v-model.number="values[field.field_key]" type="password" :inputmode="field.value_type === 'decimal' ? 'decimal' : 'numeric'" autocomplete="off" :required="field.required">
              <input v-else v-model="values[field.field_key]" :required="field.required" :type="field.sensitive ? 'password' : ['integer', 'decimal'].includes(field.value_type) ? 'number' : 'text'" :autocomplete="field.sensitive ? 'off' : undefined"
                :step="field.value_type === 'decimal' ? 'any' : undefined" @input="clearReview">
            </label>
          </template>
          <p v-if="availabilityMessage" class="availability-note" role="status">{{ availabilityMessage }}
            <button v-if="canRetryAvailability" type="button" class="button-secondary" @click="retryAvailability()">{{ useEnglishAvailability ? 'Check again' : 'ตรวจสอบอีกครั้ง' }}</button>
          </p>
          <button class="button-primary" :disabled="!ready || !catalogAvailable || busy || !selectedVariant || reqStatus !== 'success' || !selectedVariant.fromCatalogPricesVariantId?.length">
            {{ busy ? 'กำลังตรวจสอบ…' : 'ตรวจสอบข้อมูลและราคา' }}
          </button>
        </form>
        <p v-if="reqError && kind === 'prepaid'" role="alert">โหลดข้อกำหนดไม่สำเร็จ <button type="button" @click="retryFields()">ลองอีกครั้ง</button></p>
        <p v-if="quote" role="status">ข้อมูลผ่าน · {{ formatMinorUnits(quote.retail_minor, quote.currency_code) }}</p>
        <ul v-if="check && !check.valid && check.errors" role="alert">
          <li v-for="(message, key) in check.errors" :key="key">{{ fields.find(field => field.field_key === key)?.label ?? key }}: {{ message }}</li>
        </ul>
        <p v-if="failure" role="alert">{{ failure }}</p>
        <small>การซื้อและชำระเงินยังปิดอยู่</small>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.utility-picker { display: grid; gap: 10px; }
.picker-panel { min-width: 0; padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.picker-panel h2 { margin: 0; font-size: 17px; }
.picker-heading { display: flex; align-items: baseline; gap: 10px; margin-bottom: 10px; }
.picker-heading span, .picker-summary small { color: var(--muted); font-size: 13px; }
.picker-empty { display: flex; align-items: center; gap: 10px; min-height: 70px; padding: 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-soft); color: var(--muted); }
.picker-empty .store-icon { color: var(--primary-text); }
.picker-search { margin-left: auto; }
.picker-search :deep(input) { width: min(280px, 100%); min-height: 42px; padding: 0 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
.picker-options, .picker-variants { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 10px; }
.picker-prepaid { grid-template-columns: repeat(5,minmax(0,1fr)); }
.picker-option, .picker-variant { position: relative; display: flex; align-items: center; gap: 9px; min-width: 0; padding: 8px; border: 1px solid var(--border); border-radius: 8px; cursor: pointer; overflow-wrap: anywhere; }
.picker-option input, .picker-variant input { position: absolute; opacity: 0; }
.picker-option:focus-within, .picker-variant:focus-within { outline: 2px solid var(--primary); outline-offset: 2px; }
.picker-option.selected, .picker-variant.selected { border-color: var(--primary); box-shadow: inset 0 0 0 1px var(--primary); background: var(--surface-soft); }
.picker-mark { width: 54px; height: 54px; flex: none; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.picker-prepaid .picker-option { flex-direction: column; text-align: center; min-height: 110px; }
.picker-layout { display: grid; grid-template-columns: minmax(0, 3fr) minmax(210px, 0.95fr); gap: 10px; align-items: start; }
.picker-product { padding: 14px; margin: 10px 0; border: 1px solid var(--border); border-radius: 8px; background: var(--surface-soft); font-weight: 700; }
.picker-product small { display: block; color: var(--muted); }
.picker-variant { display: grid; padding: 12px; }
.picker-variant span, .picker-summary strong { color: var(--primary-text); }
.picker-summary p { display: flex; justify-content: space-between; gap: 8px; }
.picker-summary .button-primary { width: 100%; margin-bottom: 8px; background: var(--primary); color: white; }
@media (max-width: 760px) {
  .picker-heading { flex-wrap: wrap; }
  .picker-search { width: 100%; margin-left: 0; }
  .picker-options, .picker-prepaid, .picker-variants { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; }
  .picker-layout { grid-template-columns: 1fr; }
  .picker-option { flex-direction: column; text-align: center; }
}

.picker-main { display: grid; gap: 10px; min-width: 0; }
.picker-field { display: grid; gap: 5px; margin-top: 10px; }
.picker-field input:not([type=checkbox]), .picker-field select { min-width: 0; width: 100%; min-height: 42px; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
.picker-summary .button-primary { width: 100%; padding: 10px; border-radius: 8px; }
.picker-summary .button-primary:disabled { opacity: .6; cursor: not-allowed; }
.picker-option::after, .picker-variant::after { content: ''; position: absolute; top: 8px; right: 8px; width: 18px; height: 18px; border: 1px solid var(--border); border-radius: 50%; }
.picker-option.selected::after, .picker-variant.selected::after { content: '✓'; text-align: center; line-height: 16px; color: white; background: var(--primary); border-color: var(--primary); }
.picker-variant { padding-right: 30px; }

.picker-heading { align-items:center; }
.picker-mark { display:grid; place-items:center; padding:3px; color:var(--primary-text); font-size:12px; font-weight:800; text-align:center; overflow-wrap:anywhere; box-shadow:0 2px 5px rgb(16 38 63 / 6%); }
.picker-option { min-height:72px; }
.picker-prepaid .picker-option { min-height:112px; gap:8px; justify-content:center; }
.picker-product { display:flex; align-items:center; gap:12px; margin:10px 0 0; padding:10px; }
.picker-product .picker-mark { width:50px; height:50px; }
.picker-main .picker-product { min-height:72px; }
.picker-variants { margin-top:12px; }
.picker-variant { padding:10px; gap:3px; align-content:start; overflow:hidden; }
.picker-variant > small, .picker-variant > span small { font-size:12px; font-weight:400; color:var(--muted); }
.picker-variant > strong { font-size:17px; }
.picker-variant > span { display:grid; gap:2px; border-top:1px solid var(--border); margin:5px -10px -10px; padding:8px 10px; font-size:17px; font-weight:700; }
.picker-summary .picker-total { align-items:center; padding:10px; border-radius:8px; border:1px solid var(--border); background:var(--surface-soft); }
.picker-total strong { font-size:22px; }
.picker-summary .picker-product small { margin-top:2px; }
@media(max-width:760px) { .picker-option { flex-direction:column; justify-content:center; text-align:center; min-height:100px; padding:8px 20px; } .picker-mark { width:46px; height:46px; } }
.availability-note { display:flex; flex-wrap:wrap; align-items:center; gap:8px; color:var(--muted); font-size:13px; }
.availability-note .button-secondary { min-height:32px; padding:4px 9px; }
.picker-placeholder {cursor:default}
.picker-placeholder-line {height:9px;width:35%;border-radius:4px;background:var(--surface-soft)}
.picker-placeholder .picker-mark {background:var(--surface-soft)}
.picker-prepaid .picker-placeholder-line {width:55%}
.picker-placeholder-variant {min-height:112px}
.picker-placeholder-variant > .picker-placeholder-line {margin:6px 0;padding:0;border:0;width:40%}
.picker-search {width:min(390px,100%)}
.picker-search :deep(.utility-search) {display:flex;flex-wrap:nowrap;align-items:center}
.picker-search :deep(.utility-search input) {width:0;min-width:0;flex:1}
.picker-summary-details {display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0;font-size:14px}
.picker-summary-details dt {color:var(--muted)}
.picker-summary-details dd {margin:0;text-align:end;font-weight:700}
.picker-field small {color:var(--muted)}
</style>

<style scoped>
.picker-mark:has(img) { padding:0; overflow:hidden; }
.picker-mark img { display:block; width:100%; height:100%; object-fit:cover; }
</style>

<style scoped>
.picker-option strong { min-width:0; font-size:14px; }
.picker-heading h2 { font-weight:750; }
.picker-search :deep(.utility-search) { gap:6px; }
.picker-search :deep(.utility-search input) { padding-left:36px; }
@media(max-width:760px) {
  .picker-heading { display:flex; flex-wrap:wrap; gap:6px 10px; margin-bottom:10px; }
  .picker-search { flex-basis:100%; }
  .picker-option { min-height:104px; }
}
</style>
