<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

const props = withDefaults(defineProps<{ scopeV2Enabled?: boolean; authorized: boolean; locked?: boolean; accessRevoked?: boolean }>(), { scopeV2Enabled: false, locked: false })
const emit = defineEmits<{ refresh: []; busy: [value: boolean]; accessDenied: [status: 401 | 403] }>()
type Scope = 'global' | 'provider' | 'category' | 'market' | 'product' | 'variant'
type RuleType = 'markup_rate' | 'markup_fixed' | 'fixed_price'
type Receipt = {
  id?: unknown; active?: unknown; global_scope?: unknown; provider_id?: unknown; category_id?: unknown
  market_id?: unknown; product_id?: unknown; variant_id?: unknown; rule_type?: unknown
  currency_code?: unknown; minimum_minor?: unknown; priority?: unknown; rate?: unknown; fixed_minor?: unknown
}
const app = useNuxtApp()
const { $api } = app
const draftLock: { attempt?: symbol } = draftLocks.get(app) ?? {}
draftLocks.set(app, draftLock)
const scope = ref<Scope>('market')
const scopeId = ref('')
const ruleType = ref<RuleType>('markup_rate')
const currency = ref('THB')
const rate = ref('')
const fixed = ref('')
const minimum = ref('0')
const priority = ref('100')
const state = ref<'editing' | 'confirm' | 'saving' | 'created' | 'uncertain'>(draftLock.attempt ? 'uncertain' : 'editing')
const message = ref(draftLock.attempt ? 'ยังยืนยันผลการสร้างไม่ได้ กรุณาโหลดรายการและตรวจสอบก่อนสร้างกฎใหม่' : '')
let accessEpoch = 0
const form = ref<HTMLFormElement>()
const confirmButton = ref<HTMLButtonElement>()
const scopes: Array<{ value: Scope; label: string; extended?: boolean }> = [
  { value: 'global', label: 'ทุกตลาด', extended: true },
  { value: 'provider', label: 'Provider', extended: true },
  { value: 'category', label: 'หมวดหมู่', extended: true },
  { value: 'market', label: 'ตลาด' },
  { value: 'product', label: 'สินค้า' },
  { value: 'variant', label: 'ตัวเลือกสินค้า' },
]
const availableScopes = computed(() => scopes.filter(item => !item.extended || props.scopeV2Enabled))
const scopeLabel = computed(() => scopes.find(item => item.value === scope.value)?.label ?? '')
const validScope = computed(() => availableScopes.value.some(item => item.value === scope.value))
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function integer(value: string, max = Number.MAX_SAFE_INTEGER): number | undefined {
  if (!/^\d+$/.test(value)) return undefined
  const n = Number(value)
  return Number.isSafeInteger(n) && n <= max ? n : undefined
}
function buildPayload() {
  if (!props.authorized || props.locked || !validScope.value || !/^[A-Z]{3}$/.test(currency.value)) return
  const id = scopeId.value.trim().toLowerCase()
  if (scope.value !== 'global' && !uuid.test(id)) return
  const minimumMinor = integer(minimum.value)
  const order = integer(priority.value, 10000)
  if (minimumMinor === undefined || order === undefined) return
  const value = ruleType.value === 'markup_rate'
    ? (/^\d{1,3}(\.\d{1,8})?$/.test(rate.value) ? { rate: rate.value } : undefined)
    : (integer(fixed.value) === undefined ? undefined : { fixed_minor: integer(fixed.value)! })
  if (!value) return
  const scopeField = scope.value === 'global' ? { global_scope: true } : { [scope.value + '_id']: id }
  return { ...scopeField, currency_code: currency.value, rule_type: ruleType.value, ...value,
    minimum_minor: minimumMinor, priority: order, active: false }
}
async function review() {
  if (state.value !== 'editing' || !buildPayload()) {
    message.value = 'กรุณาตรวจสอบขอบเขต รหัส สกุลเงิน และค่าตัวเลข'
    return
  }
  message.value = ''
  state.value = 'confirm'
  await nextTick()
  confirmButton.value?.focus()
}
// Prisma serializes Decimal as a string, including scientific notation for small rates.
// Compare exact values at the API's eight-decimal precision without floating point.
function rateUnits(value: unknown): bigint | undefined {
  if (typeof value !== 'string' || value.length > 64) return
  const match = /^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(value)
  if (!match) return
  const fraction = match[2] ?? ''
  const exponent = Number(match[3] ?? '0')
  if (!Number.isInteger(exponent) || Math.abs(exponent) > 32) return
  const digits = BigInt(match[1]! + fraction)
  const power = 8 + exponent - fraction.length
  const factor = BigInt(10) ** BigInt(Math.abs(power))
  if (power >= 0) return digits * factor
  return digits % factor === BigInt(0) ? digits / factor : undefined
}
function minorMatches(value: unknown, expected: number): boolean {
  return typeof value === 'string' && /^\d{1,64}$/.test(value) && BigInt(value) === BigInt(expected)
}
function receiptMatches(value: unknown, payload: NonNullable<ReturnType<typeof buildPayload>>): value is Receipt & { id: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const receipt = value as Receipt
  if (typeof receipt.id !== 'string' || !uuid.test(receipt.id) || receipt.active !== false
    || receipt.rule_type !== payload.rule_type || receipt.currency_code !== payload.currency_code
    || receipt.priority !== payload.priority || !minorMatches(receipt.minimum_minor, payload.minimum_minor)) return false
  const fields = ['provider_id', 'category_id', 'market_id', 'product_id', 'variant_id'] as const
  const requested = payload as Record<string, unknown>
  if (requested.global_scope === true ? receipt.global_scope !== true : receipt.global_scope !== undefined && receipt.global_scope !== false) return false
  for (const field of fields) {
    const expected = requested[field], actual = receipt[field]
    if (typeof expected === 'string') {
      if (typeof actual !== 'string' || actual.toLowerCase() !== expected.toLowerCase()) return false
    } else if (actual !== null && actual !== undefined) return false
  }
  if (payload.rule_type === 'markup_rate') {
    const expected = rateUnits(payload.rate)
    return expected !== undefined && rateUnits(receipt.rate) === expected && receipt.fixed_minor == null
  }
  return payload.fixed_minor !== undefined && minorMatches(receipt.fixed_minor, payload.fixed_minor) && receipt.rate == null
}
async function submit() {
  if (state.value !== 'confirm') return
  if (draftLock.attempt) {
    state.value = 'uncertain'; message.value = 'ยังยืนยันผลการสร้างไม่ได้ กรุณาโหลดรายการและตรวจสอบก่อนสร้างกฎใหม่'; return
  }
  const payload = buildPayload()
  if (!payload) { state.value = 'editing'; message.value = 'สิทธิ์หรือข้อมูลเปลี่ยนแปลง กรุณาตรวจสอบอีกครั้ง'; return }
  const epoch = accessEpoch
  const attempt = Symbol()
  draftLock.attempt = attempt
  state.value = 'saving'
  emit('busy', true)
  try {
    const receipt = await $api.postJson<typeof payload, unknown>('v1/catalog/pricing-rules', payload)
    if (epoch !== accessEpoch) return
    if (!receiptMatches(receipt, payload)) throw new Error('Unexpected receipt')
    state.value = 'created'
    message.value = 'สร้างกฎราคาแบบปิดใช้งานแล้ว รหัส ' + receipt.id
  } catch (cause) {
    if (epoch !== accessEpoch) return
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      state.value = 'uncertain'
      message.value = ''
      emit('accessDenied', cause.status)
    } else if (cause instanceof ApiRequestError && [400, 422].includes(cause.status)) {
      if (draftLock.attempt === attempt) delete draftLock.attempt
      state.value = 'editing'
      message.value = 'ระบบไม่รับข้อมูล กรุณาตรวจสอบค่าที่กรอก'
    } else {
      state.value = 'uncertain'
      message.value = 'ยังยืนยันผลการสร้างไม่ได้ กรุณาโหลดรายการและตรวจสอบก่อนสร้างกฎใหม่'
    }
  } finally {
    emit('busy', false)
  }
}
function newDraft() {
  if (state.value !== 'created') return
  delete draftLock.attempt
  scope.value = 'market'; scopeId.value = ''; rate.value = ''; fixed.value = ''
  minimum.value = '0'; priority.value = '100'; ruleType.value = 'markup_rate'
  message.value = ''; state.value = 'editing'
}
onBeforeUnmount(() => { accessEpoch++; emit('busy', false) })
watch(() => props.accessRevoked, revoked => {
  if (!revoked) return
  accessEpoch++
  const submitted = state.value === 'saving' || state.value === 'created' || state.value === 'uncertain'
  scope.value = 'market'; scopeId.value = ''; ruleType.value = 'markup_rate'; currency.value = 'THB'
  rate.value = ''; fixed.value = ''; minimum.value = '0'; priority.value = '100'
  state.value = submitted ? 'uncertain' : 'editing'
  message.value = submitted ? 'ยังยืนยันผลการสร้างไม่ได้ กรุณาโหลดรายการและตรวจสอบก่อนสร้างกฎใหม่' : ''
}, { flush: 'sync', immediate: true })
watch(() => props.scopeV2Enabled, enabled => {
  if (!enabled && !availableScopes.value.some(item => item.value === scope.value)) {
    scope.value = 'market'; scopeId.value = ''
    if (state.value === 'confirm') state.value = 'editing'
  }
})
</script>

<template>
  <section v-if="authorized" class="pricing-draft" aria-labelledby="pricing-draft-title">
    <h2 id="pricing-draft-title">สร้างกฎราคาแบบปิดใช้งาน</h2>
    <p>กฎใหม่จะยังไม่ถูกนำไปใช้จนกว่าจะเปิดใช้งานจากรายการกฎราคา</p>
    <form v-if="state === 'editing'" ref="form" @submit.prevent="review">
      <fieldset :disabled="locked" class="draft-fieldset">
      <div class="draft-fields">
        <label>ขอบเขต
          <select v-model="scope" @change="scopeId = ''">
            <option v-for="item in availableScopes" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </label>
        <label v-if="scope !== 'global'">รหัส{{ scopeLabel }}
          <input v-model.trim="scopeId" required placeholder="UUID" autocomplete="off">
        </label>
        <label>สกุลเงิน <input v-model.trim="currency" maxlength="3" pattern="[A-Z]{3}" required></label>
        <label>ประเภทกฎ
          <select v-model="ruleType"><option value="markup_rate">Markup (%)</option><option value="markup_fixed">Markup จำนวนคงที่</option><option value="fixed_price">ราคาคงที่</option></select>
        </label>
        <label v-if="ruleType === 'markup_rate'">Markup (%)
          <input v-model.trim="rate" inputmode="decimal" required placeholder="0">
        </label>
        <label v-else>จำนวน (หน่วยย่อย)
          <input v-model.trim="fixed" inputmode="numeric" required placeholder="0">
        </label>
        <label>ราคาขั้นต่ำ (หน่วยย่อย) <input v-model.trim="minimum" inputmode="numeric" required></label>
        <label>ลำดับความสำคัญ <input v-model.trim="priority" inputmode="numeric" required></label>
      </div>
      <button class="button-secondary" type="submit">ตรวจสอบกฎราคา</button>
      </fieldset>
    </form>
    <div v-else-if="state === 'confirm' || state === 'saving'" class="draft-review">
      <h3>ยืนยันสร้างกฎที่ยังไม่เปิดใช้</h3>
      <p>{{ scopeLabel }} <template v-if="scope !== 'global'">· {{ scopeId }}</template></p>
      <p>{{ ruleType }} · {{ ruleType === 'markup_rate' ? rate + '%' : fixed + ' หน่วยย่อย' }} · {{ currency }}</p>
      <p>ขั้นต่ำ {{ minimum }} หน่วยย่อย · ลำดับ {{ priority }}</p>
      <button ref="confirmButton" type="button" class="button-secondary"  :disabled="state === 'saving' || !authorized || locked" @click="submit">{{ state === 'saving' ? 'กำลังสร้าง…' : 'ยืนยันสร้าง' }}</button>
      <button type="button" class="button-secondary" :disabled="state === 'saving'" @click="state = 'editing'">แก้ไข</button>
    </div>
    <p v-if="message" :role="state === 'created' ? 'status' : 'alert'">{{ message }}</p>
    <div v-if="state === 'created' || state === 'uncertain'" class="draft-actions">
      <button class="button-secondary" type="button" @click="emit('refresh')">โหลดรายการกฎใหม่</button>
      <button v-if="state === 'created'" class="button-secondary" type="button" @click="newDraft">สร้างกฎถัดไป</button>
    </div>
  </section>
</template>

<style scoped>
.pricing-draft { margin-block: 14px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.pricing-draft h2, .pricing-draft h3 { margin: 0 0 8px; font-weight: 700; }
.pricing-draft p { margin: 6px 0 12px; color: var(--muted); overflow-wrap: anywhere; }
.draft-fieldset { min-width: 0; padding: 0; margin: 0; border: 0; }
.draft-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr)); gap: 12px; margin-bottom: 12px; }
.draft-fields label { display: grid; gap: 5px; min-width: 0; font-size: 14px; font-weight: 600; }
.draft-fields input, .draft-fields select { width: 100%; min-width: 0; min-height: 40px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 7px; background: var(--surface); color: var(--text); }
.draft-review, .draft-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.draft-review h3, .draft-review p { flex-basis: 100%; }
</style>

<script lang="ts">
// Keep only a non-sensitive attempt marker across client navigation and reauthorization.
const draftLocks = new WeakMap<object, { attempt?: symbol }>()
</script>
