<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import { couponRules } from '../../../i18n/couponRules'

type Value = string | number | boolean | string[] | null
const props = defineProps<{ menu: string; row?: Record<string, Value> & { id: string; label: string; status: string } }>()
const emit = defineEmits<{ saved: [] }>()
const session = useSession()
const { locale } = useI18n({ useScope: 'global' })
const couponText = computed(() => couponRules[locale.value as keyof typeof couponRules] ?? couponRules.th)
const rights = computed(() => session.account?.permissions ?? [])
const row = props.row
function localTime(timestamp: Value | undefined) {
  if (typeof timestamp !== 'string' || !timestamp) return ''
  const date = new Date(timestamp)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 23)
}
const coupon = reactive({
  starts: localTime(row?.starts_at), ends: localTime(row?.expires_at),
  total: String(row?.usage_limit ?? ''), perBuyer: String(row?.per_customer_limit ?? ''),
  minimum: row?.minimum_subtotal == null ? '' : (Number(row.minimum_subtotal) / 100).toFixed(2),
  tier: String(row?.eligible_membership ?? ''),
  scope: row?.eligible_game_id != null ? 'game' : row?.eligible_product_id != null ? 'product' : 'any',
  scopeId: String(row?.eligible_product_id ?? row?.eligible_game_id ?? ''),
})
function saveCoupon() {
  const starts = coupon.starts ? new Date(coupon.starts) : null
  const ends = coupon.ends ? new Date(coupon.ends) : null
  if (starts && ends && ends <= starts) {
    error.value = couponText.value.endAfterStart
    return
  }
  const body = {
    code: form.id.trim().toUpperCase(), discount: form.discount, active: form.enabled ? 1 : 0,
    starts_at: starts?.toISOString() ?? null, expires_at: ends?.toISOString() ?? null,
    usage_limit: coupon.total === '' ? null : Number(coupon.total),
    per_customer_limit: coupon.perBuyer === '' ? null : Number(coupon.perBuyer),
    minimum_subtotal: coupon.minimum === '' ? null : Math.round(Number(coupon.minimum) * 100),
    eligible_membership: coupon.tier.trim() || null,
    eligible_game_id: coupon.scope === 'game' ? Number(coupon.scopeId) : null,
    eligible_product_id: coupon.scope === 'product' ? Number(coupon.scopeId) : null,
    confirmed: true,
  }
  if (!window.confirm(`Promotion ${body.code}: ${body.discount}% discount, ${body.active ? 'enabled' : 'disabled'}. Confirm this financial change?`)) return
  return send('admin-center/promotions', body)
}
const form = reactive({
  id: row?.id ?? '', name: row?.label ?? '', status: row?.status ?? '', membership: String(row?.membership ?? 'standard'),
  category: String(row?.category ?? ''), platform: String(row?.platform ?? ''), description: String(row?.description ?? ''),
  unit: String(row?.unit ?? ''), minimum: Number(row?.minimum ?? 1), maximum: Number(row?.maximum ?? 100),
  cost: Number(row?.cost ?? 0), price: Number(row?.price ?? 0), floor: Number(row?.minimum_price ?? 0),
  markup: row?.markup_bps == null ? 0 : Number(row.markup_bps) / 100, mode: row?.markup_bps == null ? 'fixed' : 'percentage',
  clearPromotion: false,
  discount: Number(row?.discount ?? 0), amount: 0, enabled: props.menu === 'promotions' && row?.active != null ? Boolean(row.active) : !['paused', 'disabled'].includes(row?.status ?? ''),
  interval: Number(row?.interval_minutes ?? 60), reason: '', account: '', codes: '',
  permissions: Array.isArray(row?.permissions) ? [...row.permissions] : [] as string[],
})
const permissions = ref<{ code: string; label: string }[]>([])
const memberships = ref<string[]>([])
const busy = ref(false)
const error = ref('')
let walletRequest = ''
let walletPayload = ''
const numericId = computed(() => Number(form.id.split(':').at(-1)))
const testDeposit = computed(() => form.id.startsWith('sandbox:'))
const formAvailable = computed(() => {
  if (props.menu === 'packages') return rights.value.includes('finance') || rights.value.includes('roles')
  if (props.menu === 'membership') return rights.value.includes('users') && rights.value.includes('finance')
  if (props.menu === 'services') return !row?.external_id && !row?.id.startsWith('social:')
  if (props.menu === 'orders') return form.id.startsWith('social:') && ['pending','processing'].includes(form.status)
  if (props.menu === 'payments') return testDeposit.value
  if (props.menu === 'pricing') return form.id.startsWith('current-package:')
  if (props.menu === 'providers') return ['24term','24social'].includes(form.id)
  return true
})

async function send(path: string, body: object) {
  if (busy.value) return
  busy.value = true; error.value = ''
  try {
    await api(path, { body, csrf: session.account?.csrf })
    form.codes = ''; emit('saved')
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
function save() {
  const id = numericId.value
  switch (props.menu) {
    case 'customers':
      return send('admin/user', { id, membership: form.membership, suspended: form.status === 'suspended' ? 1 : 0 })
    case 'roles':
      return send('admin/role', { id: row ? id : undefined, name: form.name, permissions: form.permissions })
    case 'providers':
      return send('admin-center/providers/schedule', { provider: form.id, interval_minutes: form.interval, enabled: form.enabled })
    case 'games':
      return send('admin/game-metadata', { id, category: form.category })
    case 'packages':
    case 'pricing': {
      const amount = Math.round(form.amount * 100)
      const method = form.mode === 'percentage' ? 'percentage markup' : form.mode === 'fixed_markup' ? 'fixed markup' : 'fixed price'
      const current = row?.price == null ? 'no current price' : `current price ${row.price} satang`
      if (!window.confirm(`Package ${id}: ${current}; set ${method} amount to ${amount} satang${form.clearPromotion ? ' and clear its promotion' : ''}?`)) return
      return send('admin/game-price', {
        id, mode: form.mode, amount, confirmed: true,
        ...(form.clearPromotion ? { promotion: '' } : {}),
      })
    }
    case 'services':
      if (!window.confirm('Confirm the service pricing and save this draft for review?')) return
      return send('admin-center/services', {
        confirmed: true,
        id: row ? id : null, name: form.name, category: form.category, platform: form.platform, description: form.description,
        unit: form.unit, minimum: form.minimum, maximum: form.maximum, cost: form.cost, price: form.price,
        minimum_price: form.floor, markup_bps: form.mode === 'percentage' ? Math.round(form.markup * 100) : null,
      })
    case 'inventory':
      return send('shop/staff/inventory/' + id + '/withdraw', { request_id: crypto.randomUUID(), reason: form.reason })
    case 'orders':
      return send('admin/advance', { order_id: id, expected_status: form.status })
    case 'payments':
      return send('admin/test-deposits/' + form.id.slice(8) + '/reconcile', {})
    case 'refunds':
      return send('shop/staff/orders/' + id + '/refund', { reason: form.reason })
    case 'wallets': {
      const body = { customer_id: id, amount: form.amount, reason: form.reason }
      const serialized = JSON.stringify(body)
      if (serialized !== walletPayload) { walletPayload = serialized; walletRequest = crypto.randomUUID() }
      return send('admin/wallet-adjust', { ...body, request_id: walletRequest })
    }
    case 'promotions':
      return saveCoupon()
    case 'membership':
      if (!window.confirm(`Membership ${form.id}: set ${form.discount}% discount for ${form.name}. Confirm this financial change?`)) return
      return send('admin-center/membership', { id: form.id, label: form.name, discount: form.discount, confirmed: true })
  }
}
function remove() {
  if (!row || !window.confirm('ลบ ' + row.label + '?')) return
  return props.menu === 'roles' ? send('admin/role', { id: numericId.value, delete: true })
    : send('admin-center/membership/' + encodeURIComponent(form.id) + '/delete', { confirmed: true })
}
onMounted(async () => {
  try {
    if (props.menu === 'roles') permissions.value = (await api<{ permissions: typeof permissions.value }>('admin-center/roles/options')).permissions
    if (props.menu === 'customers') memberships.value = (await api<{ rows: { id: string }[] }>('admin-center/lists/membership?size=100')).rows.map(item => item.id)
  } catch (failure) { error.value = (failure as Error).message }
})
</script>

<template>
  <section v-if="formAvailable" class="admin-record surface">
    <h3>{{ row ? 'จัดการ ' + row.label : 'สร้างรายการ' }}</h3>
    <p v-if="error" role="alert">{{ error }}</p>
    <form class="form-grid" @submit.prevent="save">
      <template v-if="menu === 'customers'">
        <label>ระดับสมาชิก<select v-model="form.membership" required><option v-for="item in memberships" :key="item">{{ item }}</option></select></label>
        <label>สถานะบัญชี<select v-model="form.status"><option value="active">เปิดใช้งาน</option><option value="suspended">ระงับ</option></select></label>
      </template>
      <template v-if="menu === 'roles'">
        <label>ชื่อบทบาท<input v-model="form.name" minlength="2" maxlength="60" required></label>
        <fieldset><legend>สิทธิ์ของบทบาท</legend><label v-for="permission in permissions" :key="permission.code" class="inline-choice"><input v-model="form.permissions" type="checkbox" :value="permission.code"> {{ permission.label }}</label></fieldset>
      </template>
      <template v-if="menu === 'providers'">
        <label>ความถี่ (นาที)<input v-model.number="form.interval" type="number" min="5" max="1440" required></label>
        <label class="inline-choice"><input v-model="form.enabled" type="checkbox"> เปิด Scheduled Sync แบบอ่านอย่างเดียว</label>
      </template>
      <label v-if="menu === 'games'">หมวดหมู่เกม<input v-model="form.category" maxlength="80"></label>
      <template v-if="['packages','pricing'].includes(menu) && rights.includes('finance')">
        <p v-if="row?.promotion != null">{{ $t('providerCatalog.038') }} {{ Number(row.promotion) / 100 }} THB</p>
        <label v-if="row?.promotion != null" class="inline-choice"><input v-model="form.clearPromotion" type="checkbox"> {{ $t('providerCatalog.039') }}</label>
        <label>วิธีราคา<select v-model="form.mode"><option value="fixed">ราคาขาย (บาท)</option><option value="percentage">Markup (%)</option><option value="fixed_markup">Markup (บาท)</option></select></label>
        <label>ราคา / ส่วนต่าง<input v-model.number="form.amount" type="number" step="0.01" min="0" required></label>
      </template>
      <template v-if="menu === 'services'">
        <label>ชื่อบริการ<input v-model="form.name" maxlength="120" required></label>
        <label>หมวดหมู่<input v-model="form.category" maxlength="80" required></label>
        <label>แพลตฟอร์ม<input v-model="form.platform" maxlength="50" required></label>
        <label>รายละเอียด<textarea v-model="form.description" maxlength="1000" required></textarea></label>
        <label>หน่วย<input v-model="form.unit" maxlength="40" required></label>
        <label>จำนวนขั้นต่ำ<input v-model.number="form.minimum" type="number" min="1" max="1000000" required></label>
        <label>จำนวนสูงสุด<input v-model.number="form.maximum" type="number" :min="form.minimum" max="1000000" required></label>
        <label>ต้นทุน (สตางค์)<input v-model.number="form.cost" type="number" min="0" max="10000000" required></label>
        <label>วิธีราคา<select v-model="form.mode"><option value="fixed">ราคาขายคงที่</option><option value="percentage">Markup (%)</option></select></label>
        <label v-if="form.mode === 'percentage'">Markup (%)<input v-model.number="form.markup" type="number" step="0.01" min="0" max="1000" required></label>
        <label v-else>ราคาขาย (สตางค์)<input v-model.number="form.price" type="number" min="1" max="10000000" required></label>
        <label>ราคาขั้นต่ำ (สตางค์)<input v-model.number="form.floor" type="number" min="0" max="10000000" required></label>
      </template>
      <label v-if="menu === 'wallets'">ยอดปรับ Test Wallet (สตางค์)<input v-model.number="form.amount" type="number" min="-1000000" max="1000000" required></label>
      <label v-if="menu === 'wallets' || (menu === 'inventory' && row?.status === 'available')">เหตุผล<input v-model="form.reason" required minlength="3" maxlength="240"></label>
      <label v-if="menu === 'refunds'">เหตุผลคืนเงิน<input v-model="form.reason" required minlength="10" maxlength="500"></label>
      <template v-if="menu === 'promotions' || menu === 'membership'">
        <label>รหัส<input v-model="form.id" :readonly="!!row" required maxlength="30" :pattern="menu === 'promotions' ? '[a-zA-Z0-9_\\x2D]{2,30}' : undefined"></label>
        <label v-if="menu === 'membership'">ชื่อระดับสมาชิก<input v-model="form.name" maxlength="80" required></label>
        <label>ส่วนลด (%)<input v-model.number="form.discount" type="number" :min="menu === 'membership' ? 0 : 1" max="50" required></label>
        <template v-if="menu === 'promotions'">
          <p>{{ couponText.usage.replace('{count}', String(row?.redemptions ?? 0)) }}</p>
          <label>{{ couponText.starts }}<input v-model="coupon.starts" name="starts" type="datetime-local" step="any"></label>
          <label>{{ couponText.expires }}<input v-model="coupon.ends" name="ends" type="datetime-local" step="any"></label>
          <label>{{ couponText.total }}<input v-model="coupon.total" name="total" type="number" min="1" max="9007199254740991"></label>
          <label>{{ couponText.perAccount }}<input v-model="coupon.perBuyer" name="perBuyer" type="number" min="1" max="9007199254740991"></label>
          <label>{{ couponText.minimum }}<input v-model="coupon.minimum" name="minimum" type="number" min="0.01" step="0.01" max="90071992547409"></label>
          <label>{{ couponText.membership }}<input v-model="coupon.tier" name="tier" maxlength="40" pattern="[a-z][a-z0-9_\x2D]{1,39}"></label>
          <label>{{ couponText.scope }}<select v-model="coupon.scope" name="scope" @change="coupon.scopeId = ''">
            <option value="any">{{ couponText.any }}</option>
            <option value="game">{{ couponText.game }}</option>
            <option value="product">{{ couponText.product }}</option>
          </select></label>
          <label v-if="coupon.scope !== 'any'">{{ coupon.scope === 'game' ? couponText.gameId : couponText.productId }}
            <input v-model="coupon.scopeId" name="scopeId" type="number" min="1" max="9007199254740991" required>
          </label>
          <label class="inline-choice"><input v-model="form.enabled" type="checkbox"> {{ couponText.enabled }}</label>
        </template>
      </template>
      <button v-if="(menu !== 'inventory' || row?.status === 'available') && (menu !== 'packages' || rights.includes('finance'))" class="primary" :disabled="busy">
        {{ menu === 'orders' ? 'ดำเนินการขั้นถัดไป' : menu === 'inventory' ? 'ถอนสต็อก' : menu === 'payments' ? 'ตรวจสอบ Sandbox Payment' : menu === 'services' ? 'บันทึกฉบับร่าง' : menu === 'refunds' ? 'คืน Test Wallet' : 'บันทึก' }}
      </button>
      <button v-if="row && ['roles','membership'].includes(menu)" :disabled="busy" type="button" @click="remove">ลบรายการ</button>
    </form>
    <form v-if="menu === 'roles' && row" class="form-grid" @submit.prevent="send('admin/role-assignment', { id: Number(form.account), role_id: numericId })">
      <label>รหัสบัญชีเจ้าหน้าที่<input v-model="form.account" type="number" min="1" required></label>
      <div class="button-row">
        <button :disabled="busy">มอบหมายบทบาท</button>
        <button type="button" :disabled="busy || Number(form.account) < 1" @click="send('admin/role-assignment', { id: Number(form.account), role_id: null })">ถอนบทบาท</button>
      </div>
    </form>
    <form v-if="menu === 'packages' && rights.includes('roles')" class="form-grid" @submit.prevent="send('admin/game-publish', { id: numericId, publish: row?.status === 'published' ? 0 : 1, note: form.reason })">
      <label>หลักฐานตรวจสิทธิ์<input v-model="form.reason" required minlength="10" maxlength="500"></label>
      <button :disabled="busy">{{ row?.status === 'published' ? 'หยุดเผยแพร่' : 'เผยแพร่แพ็กเกจ' }}</button>
    </form>
    <form v-if="menu === 'inventory' && row" class="form-grid"
      @submit.prevent="send('shop/staff/products/' + row.product_id + '/stock', { codes: form.codes.split(/\r?\n/).map(code => code.trim()).filter(Boolean) })">
      <label>เพิ่มรหัสสินค้า #{{ row.product_id }} (หนึ่งรหัสต่อบรรทัด)<textarea v-model="form.codes" rows="3" maxlength="8100" autocomplete="off" required></textarea></label>
      <button :disabled="busy">เพิ่มสต็อก</button>
    </form>
  </section>
</template>

<style scoped>
.admin-record { display: grid; gap: var(--space-grid); min-inline-size: 0; padding: var(--space-panel); }
.admin-record :is(form, fieldset, label) { min-inline-size: 0; }
.form-grid { display: grid; gap: var(--space-grid); grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); align-items: end; }
.form-grid > :is(fieldset, .button-row, p) { grid-column: 1 / -1; }
.form-grid :is(input:not([type="checkbox"]), select, textarea) { min-inline-size: 0; inline-size: 100%; }
.form-grid :is(button, input:not([type="checkbox"]), select, textarea, .inline-choice) {
  min-block-size: var(--control-min-size);
  max-inline-size: 100%;
  overflow-wrap: anywhere;
}
.inline-choice input { flex: none; }
@media (max-width: 880px), (any-pointer: coarse) {
  .form-grid :is(button, input:not([type="checkbox"]), select, textarea, .inline-choice) {
    min-block-size: max(44px, var(--control-min-size));
  }
  .form-grid button { min-inline-size: min(44px, 100%); }
}
</style>
