<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type Proposal = {
  variant_id: string; product_id: string; row_version: number; currency_code: string; minor_unit: number
  retail_minor: string; rule_id: string; rule_type: 'fixed_price' | 'markup_fixed' | 'markup_rate'
}
const props = defineProps<{
  productId: string; version: number; variants: { id: string; name: string; sku: string; status: string }[]; disabled: boolean
}>()
const emit = defineEmits<{ updated: []; expired: []; saving: [boolean] }>()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const t = (th: string, en: string) => locale.value === 'en' ? en : th
const selected = ref('')
const options = computed(() => props.variants.filter(v => v.status !== 'retired'))
const target = computed(() => options.value.find(v => v.id === selected.value))
const offer = ref<Proposal>()
const message = ref('')
const pending = ref(false)
const locked = ref(false)
const api = () => 'v1/catalog/admin/variants/' + encodeURIComponent(selected.value) + '/initial-price'
let request = 0
onBeforeUnmount(() => { request++; emit('saving', false) })
watch(selected, () => { offer.value = undefined; message.value = '' }, { flush: 'sync' })
function valid(p: Proposal) {
  return p?.product_id === props.productId && p.variant_id === selected.value && p.row_version === props.version &&
    typeof p.rule_id === 'string' && /^[a-f0-9-]{36}$/i.test(p.rule_id) && ['fixed_price', 'markup_fixed', 'markup_rate'].includes(p.rule_type) &&
    typeof p.retail_minor === 'string' && /^(0|[1-9]\d{0,15})$/.test(p.retail_minor) && Number.isSafeInteger(Number(p.retail_minor)) &&
    /^[A-Z]{3}$/.test(p.currency_code) && Number.isInteger(p.minor_unit) && p.minor_unit >= 0 && p.minor_unit <= 4
}
const display = computed(() => {
  const p = offer.value
  if (!p) return ''
  const n = p.minor_unit
  const digits = p.retail_minor.padStart(n + 1, '0')
  return (n ? digits.slice(0, -n) + '.' + digits.slice(-n) : digits) + ' ' + p.currency_code
})
function failed(error: unknown, write: boolean) {
  offer.value = undefined
  const status = error instanceof ApiRequestError ? error.status : 0
  if (status === 401) return emit('expired')
  if (status === 403) {
    locked.value = true
    message.value = t('ไม่มีสิทธิ์จัดการราคา', 'Pricing access denied.')
  } else if (write) {
    locked.value = true
    message.value = t('ยังยืนยันผลไม่ได้ โหลดสินค้าใหม่เพื่อตรวจสอบก่อนทำต่อ', 'Price not confirmed. Reload the product to verify.')
  } else {
    message.value = [400, 404, 409].includes(status)
      ? t('ตรวจสอบว่ารายการยังไม่มีราคา มีกฎที่เปิดใช้ และมีต้นทุนที่ตรวจสอบแล้วหากใช้ Markup', 'Check for an existing price, a matching active rule and a verified cost for markup.')
      : t('โหลดราคาไม่ได้ ลองใหม่อีกครั้ง', 'Could not load price. Retry.')
  }
}
async function preview() {
  if (!target.value || pending.value || locked.value || props.disabled) return
  const key = ++request
  pending.value = true
  message.value = ''
  offer.value = undefined
  try {
    const result = await $api.getJson<{ enabled: boolean; proposal: Proposal }>(api(), { cache: 'no-store' })
    if (key !== request) return
    if (result.enabled === false) {
      message.value = t('รอนโยบายราคาที่เจ้าของอนุมัติ', 'An owner-approved pricing policy is required.')
      return
    }
    if (result.enabled !== true || !valid(result.proposal)) throw new Error()
    offer.value = result.proposal
  } catch (error) {
    if (key === request) failed(error, false)
  } finally {
    if (key === request) pending.value = false
  }
}
async function apply() {
  const p = offer.value
  if (!target.value || !p || !valid(p) || pending.value || locked.value || props.disabled) return
  if (!window.confirm(t('บันทึกราคาแรกสำหรับ ', 'Set initial price for ') + target.value.sku + ' · ' + display.value + '?')) return
  const key = ++request
  pending.value = true
  emit('saving', true)
  try {
    const receipt = await $api.postJson<Proposal, Proposal & { price_id: string; effective_from: string }>(api(), p)
    if (key !== request) return
    if (!/^[a-f0-9-]{36}$/i.test(receipt.price_id) || !Number.isFinite(Date.parse(receipt.effective_from)) ||
      (Object.keys(p) as (keyof Proposal)[]).some(k => receipt[k] !== (k === 'row_version' ? p.row_version + 1 : p[k]))) throw new Error()
    offer.value = undefined
    locked.value = true
    message.value = t('บันทึกราคาแรกแล้ว', 'Initial price saved.')
    emit('updated')
  } catch (error) {
    if (key === request) failed(error, true)
  } finally {
    if (key === request) {
      pending.value = false
      emit('saving', false)
    }
  }
}
</script>

<template>
  <section class="initial-price">
    <h2>{{ t('ราคาแรกของแพ็กเกจ', 'Initial variant price') }}</h2>
    <p>{{ t('คำนวณจากกฎที่เปิดใช้งานเท่านั้น การบันทึกจะไม่เผยแพร่สินค้า', 'Uses active pricing rules. Saving keeps the product in draft.') }}</p>
    <label>{{ t('แพ็กเกจ', 'Variant') }}
      <select v-model="selected" :disabled="disabled || pending || locked">
        <option value="">{{ t('เลือกแพ็กเกจ', 'Select a variant') }}</option>
        <option v-for="item in options" :key="item.id" :value="item.id">{{ item.sku }} · {{ item.name }}</option>
      </select>
    </label>
    <button type="button" class="button-secondary" :disabled="disabled || pending || locked || !target" @click="preview">{{ t('คำนวณราคา', 'Preview price') }}</button>
    <p v-if="offer" role="status">{{ offer.rule_type }} · {{ display }}</p>
    <button v-if="offer" type="button" class="form-submit" :disabled="disabled || pending || locked" @click="apply">{{ t('ยืนยันราคาแรก', 'Confirm initial price') }}</button>
    <p v-if="message" role="status">{{ message }}</p>
  </section>
</template>

<style scoped>
.initial-price { display: grid; gap: 12px; min-width: 0; }
.initial-price label { display: grid; gap: 5px; min-width: 0; }
select { color: var(--text); background: var(--surface); padding: 8px; max-width: 100%; min-width: 0; border-radius: 8px; border: 1px solid var(--border); }
button { justify-self: start; }
</style>
