<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import V49SectionHeading from "~/components/V49SectionHeading.vue"
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '../../../utils/nuxt-api-error'
const formatMinorUnits = useCurrencyPrecision()

type Price = { currency_code: string; retail_minor: string }
type Variant = {
  id: string
  name: string
  fromDigitalMobileDetailsVariantId?: { relatedOperatorBrandId?: { name: string }; currency_code: string } | null
  fromCatalogPricesVariantId?: Price[]
}
type Product = { id: string; name: string; description?: string; fromCatalogProductVariantsProductId: Variant[] }
type Field = {
  field_key: string
  label: string
  required: boolean
  sensitive?: boolean
  value_type: 'text' | 'integer' | 'decimal' | 'select' | 'boolean'
  validation?: { options?: string[] }
}
type Fields = { fields: Field[] }
type Check = { valid: boolean; errors?: Record<string, string> }

const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const { data, status, error, refresh } = await useAsyncData<Product>(
  () => `mobile-product:${id.value}`,
  () => $api.getJson<Product>(`v1/digital/mobile/products/${encodeURIComponent(id.value)}`).catch(asNuxtApiError),
)
const notPublished = computed(() => error.value?.statusCode === 404)
const variant = ref(typeof route.query.variant === 'string' ? route.query.variant : '')
const variants = computed(() => data.value?.fromCatalogProductVariantsProductId ?? [])
watch(variants, (options) => {
  if (!options.some(option => option.id === variant.value)) variant.value = options[0]?.id ?? ''
}, { immediate: true })
const selected = computed(() => variants.value.find(option => option.id === variant.value))
const currency = computed(() => {
  const prices = selected.value?.fromCatalogPricesVariantId ?? []
  const configuredCurrency = selected.value?.fromDigitalMobileDetailsVariantId?.currency_code
  return prices.find(price => price.currency_code === configuredCurrency)?.currency_code ?? prices[0]?.currency_code
})
const variantPath = computed(() => `v1/digital/variants/${encodeURIComponent(variant.value)}`)
const { data: requirements, status: reqStatus, error: reqError, refresh: refreshRequirements } = await useAsyncData<Fields>(
  () => `mobile-fields:${variant.value}`,
  () => variant.value ? $api.getJson<Fields>(`${variantPath.value}/input-requirements`) : Promise.resolve({ fields: [] }),
)

const ready = ref(false)
onMounted(() => { ready.value = true })
const values = ref<Record<string, string | number | boolean>>({})
const check = ref<Check | null>(null)
const price = ref<Price | null>(null)
const busy = ref(false)
const formError = ref('')
const fields = computed(() => requirements.value?.fields ?? [])
const validationErrors = computed(() => check.value?.valid === false ? check.value.errors : undefined)
const heading = ref<HTMLHeadingElement>()
const productErrorPanel = ref<HTMLDivElement>()
const productRetryButton = ref<HTMLButtonElement>()
const requirementsRetryButton = ref<HTMLButtonElement>()
const reviewForm = ref<HTMLFormElement>()
const submitButton = ref<HTMLButtonElement>()
const validationSummary = ref<HTMLUListElement>()
const priceReceipt = ref<HTMLParagraphElement>()

function validationErrorId(key: string) {
  return `mobile-field-error-${encodeURIComponent(key)}`
}

function fieldErrorAttrs(key: string) {
  return validationErrors.value?.[key] ? { 'aria-invalid': true, 'aria-describedby': validationErrorId(key) } : {}
}

async function retryProduct() {
  const requested = id.value
  await refresh()
  await nextTick()
  if (requested !== id.value) return
  const target = error.value ? productRetryButton.value ?? productErrorPanel.value : heading.value
  target?.focus()
}

async function retryRequirements() {
  const requested = variantPath.value
  await refreshRequirements()
  await nextTick()
  if (requested !== variantPath.value) return
  const target = reqError.value
    ? requirementsRetryButton.value
    : reviewForm.value?.querySelector<HTMLElement>('input, select') ?? heading.value
  target?.focus()
}

function clearReview() {
  check.value = null
  price.value = null
  formError.value = ''
}

watch(variant, () => {
  values.value = {}
  clearReview()
})

async function review() {
  const currencyCode = currency.value
  if (!ready.value || !variant.value || !currencyCode || reqStatus.value !== 'success' || !fields.value.length || busy.value) return
  const path = variantPath.value
  const payload = Object.fromEntries(fields.value
    .filter(field => field.value_type === 'boolean' || values.value[field.field_key] !== undefined)
    .map(field => [field.field_key, values.value[field.field_key] ?? false]))
  clearReview()
  busy.value = true
  try {
    const validation = await $api.postJson<typeof payload, Check>(`${path}/input-validation`, payload)
    if (path !== variantPath.value) return
    if (!validation || typeof validation.valid !== 'boolean') throw new Error('Invalid validation response')
    check.value = validation
    if (validation.valid === true) {
      const quote = await $api.postJson<{ currency_code: string }, Price>(`${path}/price-preview`, { currency_code: currencyCode })
      if (!quote || quote.currency_code !== currencyCode || typeof quote.retail_minor !== 'string'
        || !/^\d{1,32}$/u.test(quote.retail_minor)) throw new Error('Invalid price preview')
      if (path === variantPath.value) price.value = quote
    }
  } catch (error) {
    if (path !== variantPath.value) return
    check.value = null
    formError.value = error instanceof ApiRequestError ? 'ข้อมูลหรือราคาปัจจุบันตรวจสอบไม่ได้' : 'เชื่อมต่อระบบไม่ได้'
  } finally {
    busy.value = false
  }
  await nextTick()
  if (path !== variantPath.value) return
  const target = validationErrors.value
    ? reviewForm.value?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? validationSummary.value
    : formError.value ? submitButton.value : priceReceipt.value
  target?.focus()
}
</script>

<template>
  <section class="page-wrap">
    <V49SectionHeading title="เติมเงินมือถือ" subtitle="Mobile top-up" icon="phone" />
    <p class="breadcrumb"><NuxtLink to="/utility/mobile">เติมเงินมือถือ</NuxtLink> / รายละเอียด</p>
    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดรายละเอียด…</div>
    <div v-else-if="error" ref="productErrorPanel" class="state-panel error-panel" role="alert" tabindex="-1">
      <template v-if="notPublished">
        ไม่พบบริการที่เผยแพร่
        <NuxtLink to="/utility/mobile" class="button-secondary">กลับไปยังรายการเติมเงินมือถือ</NuxtLink>
      </template>
      <template v-else>
        โหลดรายละเอียดไม่สำเร็จ
        <button ref="productRetryButton" type="button" class="button-secondary" :disabled="!ready" @click="retryProduct">ลองอีกครั้ง</button>
      </template>
    </div>
    <article v-else-if="data" class="utility-detail">
      <h2 ref="heading" class="page-title" tabindex="-1">{{ data.name }}</h2>
      <p v-if="data.description">{{ data.description }}</p>
      <fieldset class="choice-group" :disabled="!ready || busy">
        <legend>เครือข่ายและแพ็กเกจ</legend>
        <label v-for="option in variants" :key="option.id" class="variant-choice">
          <input v-model="variant" type="radio" name="mobile-variant" :value="option.id">
          <span>{{ option.name }} · {{ option.fromDigitalMobileDetailsVariantId?.relatedOperatorBrandId?.name ?? 'เครือข่าย' }}</span>
        </label>
      </fieldset>
      <div v-if="variant && reqStatus === 'pending'" class="state-panel" role="status">กำลังโหลดข้อกำหนด…</div>
      <div v-else-if="variant && reqError" class="state-panel error-panel" role="alert">
        โหลดข้อกำหนดไม่สำเร็จ
        <button ref="requirementsRetryButton" type="button" class="button-secondary" :disabled="!ready" @click="retryRequirements">ลองอีกครั้ง</button>
      </div>
      <form v-else-if="variant && fields.length" ref="reviewForm" :aria-busy="busy" @submit.prevent="review" @input="clearReview" @change="clearReview">
        <fieldset :disabled="!ready || busy">
          <legend>ข้อมูลสำหรับตรวจสอบ</legend>
          <label v-for="field in fields" :key="field.field_key" class="form-field">
            {{ field.label }}
            <select v-if="field.value_type === 'select'" v-model="values[field.field_key]" :required="field.required" v-bind="fieldErrorAttrs(field.field_key)">
              <option value="">เลือก</option>
              <option v-for="option in field.validation?.options ?? []" :key="option" :value="option">{{ option }}</option>
            </select>
            <input v-else-if="field.value_type === 'boolean'" v-model="values[field.field_key]" type="checkbox" v-bind="fieldErrorAttrs(field.field_key)">
            <input v-else-if="field.sensitive && ['integer', 'decimal'].includes(field.value_type)" v-model.number="values[field.field_key]" type="password" :inputmode="field.value_type === 'decimal' ? 'decimal' : 'numeric'" autocomplete="off" :required="field.required" v-bind="fieldErrorAttrs(field.field_key)">
            <input
              v-else
              v-model="values[field.field_key]"
              :required="field.required"
              :type="field.sensitive ? 'password' : field.field_key === 'mobile_number' ? 'tel' : field.value_type === 'integer' || field.value_type === 'decimal' ? 'number' : 'text'"
              :step="field.value_type === 'decimal' ? 'any' : undefined"
              :autocomplete="field.sensitive ? 'off' : field.field_key === 'mobile_number' ? 'tel' : undefined"
              v-bind="fieldErrorAttrs(field.field_key)"
            >
          </label>
          <button ref="submitButton" class="form-submit" :disabled="!currency">{{ busy ? 'กำลังตรวจสอบ…' : 'ตรวจข้อมูลและราคา' }}</button>
        </fieldset>
        <p v-if="!currency" role="status">แพ็กเกจนี้ยังไม่มีราคาที่ตรวจสอบได้</p>
        <p v-if="price" ref="priceReceipt" class="form-success" role="status" tabindex="-1">ข้อมูลผ่านการตรวจสอบ <strong>{{ formatMinorUnits(price.retail_minor, price.currency_code) }}</strong></p>
        <ul v-if="validationErrors" ref="validationSummary" class="form-error" role="alert" tabindex="-1">
          <li v-for="(message, key) in validationErrors" :id="validationErrorId(key)" :key="key">{{ fields.find(field => field.field_key === key)?.label ?? key }}: {{ message }}</li>
        </ul>
        <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      </form>
      <p class="disabled-note">เติมเงินจริงและสั่งซื้อยังปิดอยู่</p>
    </article>
  </section>
</template>

<style scoped>
.utility-detail { max-width: 680px; padding: 20px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); }
fieldset { min-inline-size: 0; border: 0; padding: 0; margin: 0 0 12px; }
fieldset legend { font-weight: 600; }
.variant-choice { display: flex; gap: 9px; padding: 11px 0; overflow-wrap: anywhere; }
.form-field input:not([type='checkbox']), .form-field select { width: 100%; min-height: 40px; padding: 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
</style>

<style scoped>
.utility-detail, .prepaid-detail { max-width:100%; margin-top:12px; }
@media(max-width:700px) { .utility-detail, .prepaid-detail { padding:12px; } }
</style>
