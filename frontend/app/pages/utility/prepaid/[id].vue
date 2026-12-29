<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import V49SectionHeading from "~/components/V49SectionHeading.vue"
import { ApiRequestError } from '@socialone/api-client'
const formatMinorUnits = useCurrencyPrecision()

type Price = { currency_code: string; retail_minor: string }
type Variant = {
  id: string
  name: string
  fromDigitalPrepaidDetailsVariantId?: { denomination_minor?: string; currency_code?: string } | null
  fromCatalogPricesVariantId?: Price[]
}
type Product = { id: string; name: string; description?: string; fromCatalogProductVariantsProductId: Variant[] }
type Availability = { available: boolean; fulfillment_ready?: boolean }
type Field = { field_key: string; label: string; required: boolean; sensitive?: boolean; value_type: string; validation?: { options?: string[] } }
type Check = { valid: boolean; errors?: Record<string, string> }
const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const productPath = computed(() => `v1/digital/prepaid/cards/${encodeURIComponent(id.value)}`)
const { data, status, error, refresh } = await useAsyncData<Product>(
  () => `prepaid-product:${id.value}`,
  () => $api.getJson<Product>(productPath.value),
)
const { data: availability, refresh: refreshAvailability } = await useAsyncData<Availability>(
  () => `prepaid-availability:${id.value}`,
  () => $api.getJson<Availability>(`${productPath.value}/availability`),
)
const variant = ref(typeof route.query.variant === 'string' ? route.query.variant : '')
const variants = computed(() => data.value?.fromCatalogProductVariantsProductId ?? [])
watch(variants, (options) => {
  if (!options.some(option => option.id === variant.value)) variant.value = options[0]?.id ?? ''
}, { immediate: true })
const currency = computed(() => {
  const selected = variants.value.find(option => option.id === variant.value)
  const prices = selected?.fromCatalogPricesVariantId ?? []
  const preferred = selected?.fromDigitalPrepaidDetailsVariantId?.currency_code
  return prices.find(price => price.currency_code === preferred)?.currency_code ?? prices[0]?.currency_code
})
const variantPath = computed(() => `v1/digital/variants/${encodeURIComponent(variant.value)}`)
const { data: requirements, status: reqStatus, error: reqError, refresh: refreshRequirements } = await useAsyncData<{ fields: Field[] }>(
  () => `prepaid-fields:${variant.value}`,
  () => variant.value ? $api.getJson<{ fields: Field[] }>(`${variantPath.value}/input-requirements`) : Promise.resolve({ fields: [] }),
)
const fields = computed(() => requirements.value?.fields ?? [])
const values = ref<Record<string, string | number | boolean>>({})
const check = ref<Check | null>(null)
const price = ref<Price | null>(null)
const failure = ref('')
const busy = ref(false)
const ready = ref(false)
onMounted(() => { ready.value = true })
function clearReview() {
  check.value = null
  price.value = null
  failure.value = ''
}
watch(variant, () => {
  values.value = {}
  clearReview()
})
async function retry() { await Promise.all([refresh(), refreshAvailability()]) }
async function review() {
  const currencyCode = currency.value
  if (!ready.value || busy.value || !variant.value || !currencyCode || reqStatus.value !== 'success') return
  const path = variantPath.value
  const payload = Object.fromEntries(fields.value
    .filter(field => field.value_type === 'boolean' || values.value[field.field_key] !== undefined)
    .map(field => [field.field_key, values.value[field.field_key] ?? false]))
  clearReview()
  busy.value = true
  try {
    const result = await $api.postJson<typeof payload, Check>(`${path}/input-validation`, payload)
    if (path !== variantPath.value) return
    if (!result || typeof result.valid !== 'boolean') throw new Error('Invalid validation response')
    check.value = result
    if (result.valid === true) {
      const quote = await $api.postJson<{ currency_code: string }, Price>(`${path}/price-preview`, { currency_code: currencyCode })
      if (!quote || quote.currency_code !== currencyCode || typeof quote.retail_minor !== 'string'
        || !/^\d{1,32}$/u.test(quote.retail_minor)) throw new Error('Invalid price preview')
      if (path === variantPath.value) price.value = quote
    }
  } catch (error) {
    if (path !== variantPath.value) return
    check.value = null
    failure.value = error instanceof ApiRequestError ? 'ข้อมูลหรือราคาปัจจุบันตรวจสอบไม่ได้' : 'เชื่อมต่อระบบไม่ได้'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="page-wrap">
    <V49SectionHeading title="บัตรเติมเงิน" subtitle="Prepaid cards" icon="card" />
    <p class="breadcrumb"><NuxtLink to="/utility/prepaid">บัตรเติมเงิน</NuxtLink> / รายละเอียด</p>
    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดรายละเอียดบัตร…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{ error instanceof ApiRequestError && error.status === 404 ? 'ไม่พบบัตรที่เผยแพร่' : 'โหลดรายละเอียดไม่สำเร็จ' }}
      <button class="button-secondary" :disabled="!ready" @click="retry()">ลองอีกครั้ง</button>
    </div>
    <article v-else-if="data" class="prepaid-detail">
      <h2 class="page-title">{{ data.name }}</h2>
      <p v-if="data.description">{{ data.description }}</p>
      <fieldset :disabled="!ready || busy">
        <legend>เลือกบัตรเติมเงิน</legend>
        <label v-for="option in variants" :key="option.id" class="variant-row">
          <input v-model="variant" type="radio" name="prepaid-variant" :value="option.id">
          <span>{{ option.name }}</span>
          <strong v-if="option.fromCatalogPricesVariantId?.[0]">{{ formatMinorUnits(option.fromCatalogPricesVariantId[0].retail_minor, option.fromCatalogPricesVariantId[0].currency_code) }}</strong>
        </label>
      </fieldset>
      <div v-if="variant && reqStatus === 'pending'" class="state-panel" role="status">กำลังโหลดข้อกำหนด…</div>
      <div v-else-if="variant && reqError" class="state-panel error-panel" role="alert">
        โหลดข้อกำหนดไม่สำเร็จ <button type="button" :disabled="!ready" @click="refreshRequirements()">ลองอีกครั้ง</button>
      </div>
      <form v-else-if="variant" :aria-busy="busy" @submit.prevent="review" @input="clearReview" @change="clearReview">
        <fieldset :disabled="!ready || busy">
          <legend>ข้อมูลสำหรับตรวจสอบ</legend>
          <label v-for="field in fields" :key="field.field_key" class="form-field">
            {{ field.label }}
            <select v-if="field.value_type === 'select'" v-model="values[field.field_key]" :required="field.required">
              <option value="">เลือก</option>
              <option v-for="option in field.validation?.options ?? []" :key="option" :value="option">{{ option }}</option>
            </select>
            <input v-else-if="field.value_type === 'boolean'" v-model="values[field.field_key]" type="checkbox">
            <input v-else-if="field.sensitive && ['integer', 'decimal'].includes(field.value_type)" v-model.number="values[field.field_key]" type="password" :inputmode="field.value_type === 'decimal' ? 'decimal' : 'numeric'" autocomplete="off" :required="field.required">
            <input v-else v-model="values[field.field_key]" :required="field.required" :type="field.sensitive ? 'password' : ['decimal', 'integer'].includes(field.value_type) ? 'number' : 'text'" :autocomplete="field.sensitive ? 'off' : undefined" :step="field.value_type === 'decimal' ? 'any' : undefined">
          </label>
          <button class="form-submit" :disabled="!currency || reqStatus !== 'success'">{{ busy ? 'กำลังตรวจสอบ…' : 'ตรวจสอบข้อมูลและราคา' }}</button>
        </fieldset>
        <p v-if="price" role="status">ข้อมูลผ่าน · {{ formatMinorUnits(price.retail_minor, price.currency_code) }}</p>
        <ul v-if="check && !check.valid && check.errors" role="alert">
          <li v-for="(message, key) in check.errors" :key="key">{{ fields.find(field => field.field_key === key)?.label ?? key }}: {{ message }}</li>
        </ul>
        <p v-if="failure" role="alert">{{ failure }}</p>
      </form>
      <p class="state-panel">{{ availability?.available ? 'มีสินค้าที่ระบบรายงานว่าพร้อม' : 'ระบบยังไม่ยืนยันความพร้อมส่งมอบ' }} · การซื้อและชำระเงินยังปิดอยู่</p>
    </article>
  </section>
</template>

<style scoped>
.prepaid-detail { max-width: 680px; padding: 20px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); }
fieldset { min-inline-size: 0; border: 0; margin: 0 0 12px; padding: 0; }
fieldset legend { font-weight: 600; }
.variant-row { display: flex; align-items: center; gap: 10px; padding: 12px 0; border-top: 1px solid var(--border); overflow-wrap: anywhere; }
.variant-row span { flex: 1; }
.form-field input:not([type='checkbox']), .form-field select { width: 100%; min-height: 40px; padding: 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
</style>

<style scoped>
.utility-detail, .prepaid-detail { max-width:100%; margin-top:12px; }
@media(max-width:700px) { .utility-detail, .prepaid-detail { padding:12px; } }
</style>
