<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { api } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

type Settings = {
  minimum_markup_bps: number; checkout_fee_bps: number; checkin_points: number; referral_points: number
  refund_window_hours: number | null; notify_restock: boolean; notify_new_products: boolean
  notify_price_changes: boolean; notify_promotions: boolean; notify_game_updates: boolean
  affiliate_enabled: boolean
}
type Audit = { id: number; actor_id: number; previous_revision: number; revision: number; action: string; rollback_of: number | null; created_at: string }
const session = useSession()
const canManage = computed(() => session.account?.permissions?.includes('finance') ?? false)
const settings = reactive<Settings>({
  minimum_markup_bps: 0, checkout_fee_bps: 0, checkin_points: 1, referral_points: 1,
  refund_window_hours: 72, notify_restock: true, notify_new_products: true,
  notify_price_changes: true, notify_promotions: true, notify_game_updates: true,
  affiliate_enabled: true,
})
const revision = ref(0)
const audit = ref<Audit[]>([])
const preview = ref<{ preview_id: string; expected_revision: number; changes: { field: string; before: unknown; after: unknown }[] }>()
const selectedAudit = ref<number | null>(null)
const confirm = ref(false)
const rollbackConfirm = ref(false)
const busy = ref(false)
const error = ref('')
const status = ref('')

watch(settings, () => { preview.value = undefined; confirm.value = false }, { flush: 'sync' })
watch(selectedAudit, () => { rollbackConfirm.value = false })
async function load() {
  if (!canManage.value) return
  busy.value = true; error.value = ''
  try {
    const result = await api<{ settings: Settings; revision: number; audit: Audit[] }>('admin-center/business-settings')
    Object.assign(settings, result.settings); revision.value = result.revision; audit.value = result.audit
    preview.value = undefined; confirm.value = false; rollbackConfirm.value = false
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
async function makePreview() {
  busy.value = true; error.value = ''; status.value = ''; preview.value = undefined; confirm.value = false
  try {
    preview.value = await api('admin-center/business-settings/preview', {
      body: { expected_revision: revision.value, settings: { ...settings } }, csrf: session.account?.csrf,
    })
    if (!preview.value?.changes.length) preview.value = undefined
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
async function applyPreview() {
  if (!preview.value || !confirm.value) return
  busy.value = true; error.value = ''; status.value = ''
  try {
    await api('admin-center/business-settings', {
      body: { preview_id: preview.value.preview_id, confirm: true }, csrf: session.account?.csrf,
    })
    status.value = 'Settings saved and audit recorded.'
    await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
async function rollback() {
  if (!selectedAudit.value || !rollbackConfirm.value) return
  busy.value = true; error.value = ''; status.value = ''
  try {
    await api('admin-center/business-settings/rollback', {
      body: { audit_id: selectedAudit.value, expected_revision: revision.value, confirm: true }, csrf: session.account?.csrf,
    })
    status.value = 'Previous settings restored as a new audited revision.'
    selectedAudit.value = null; rollbackConfirm.value = false
    await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
onMounted(() => { void load() })
</script>

<template>
  <section class="surface business-settings space-y-5" aria-labelledby="business-settings-title">
    <header class="space-y-2">
      <h1 id="business-settings-title">Business settings</h1>
      <p>Revision {{ revision }} · Changes affect new activity only. Existing orders and receipts are not rewritten.</p>
    </header>
    <p v-if="!canManage" role="alert">Finance permission is required to view or change these settings.</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="status" role="status">{{ status }}</p>
    <form v-if="canManage" class="space-y-5" @submit.prevent="makePreview">
      <fieldset :disabled="busy" class="space-y-3">
        <legend>Prices and checkout</legend>
        <label>Minimum markup for cost based pricing (basis points)
          <input v-model.number="settings.minimum_markup_bps" type="number" min="0" max="100000" step="1" required>
        </label>
        <label>Checkout fee (basis points)
          <input v-model.number="settings.checkout_fee_bps" type="number" min="0" max="2000" step="1" required>
        </label>
        <p>The fee is added to new cart quotes and allocated to their order lines. Any future refund returns the full line total, including its fee.</p>
      </fieldset>
      <fieldset :disabled="busy" class="space-y-3">
        <legend>Loyalty points</legend>
        <label>Points per completed check-in <input v-model.number="settings.checkin_points" type="number" min="0" max="100" step="1" required></label>
        <label>Points per referred account <input v-model.number="settings.referral_points" type="number" min="0" max="100" step="1" required></label>
        <p>These points are informational and have no cash value or redemption path. Membership discounts and coupons remain managed in their existing sections.</p>
      </fieldset>
      <fieldset :disabled="busy" class="space-y-3">
        <legend>Refund review guidance</legend>
        <label>Suggested review window (hours) <input v-model.number="settings.refund_window_hours" type="number" min="1" max="720" step="1" required></label>
        <p>This only flags older requests for staff review. It never blocks a refund request or repayment and does not change existing orders.</p>
      </fieldset>
      <fieldset :disabled="busy" class="space-y-2">
        <legend>In app notification categories</legend>
        <label><input v-model="settings.notify_restock" type="checkbox"> Product restock</label>
        <label><input v-model="settings.notify_new_products" type="checkbox"> New products</label>
        <label><input v-model="settings.notify_price_changes" type="checkbox"> Price changes</label>
        <label><input v-model="settings.notify_promotions" type="checkbox"> Promotions</label>
        <label><input v-model="settings.notify_game_updates" type="checkbox"> Game updates and reminders</label>
      </fieldset>
      <fieldset :disabled="busy" class="space-y-2">
        <legend>Affiliate storefront</legend>
        <label><input v-model="settings.affiliate_enabled" type="checkbox"> Show approved affiliate offers in public storefronts</label>
      </fieldset>
      <button class="primary" :disabled="busy">Preview changes</button>
    </form>
    <section v-if="preview" class="space-y-3" aria-label="Business settings preview">
      <h2>Review these changes before saving</h2>
      <ul><li v-for="change in preview.changes" :key="change.field">{{ change.field }}: {{ change.before }} → {{ change.after }}</li></ul>
      <label><input v-model="confirm" type="checkbox"> I confirm this settings change and its effect on future activity.</label>
      <button class="primary" :disabled="busy || !confirm" @click="applyPreview">Confirm and save</button>
    </section>
    <section v-if="canManage && audit.length" class="space-y-3" aria-label="Business settings audit history">
      <h2>Recent changes</h2>
      <label>Restore a previous revision
        <select v-model.number="selectedAudit"><option :value="null">Choose an audited change</option>
          <option v-for="row in audit" :key="row.id" :value="row.id">Revision {{ row.revision }} · {{ row.action }} · {{ row.created_at }}</option>
        </select>
      </label>
      <label v-if="selectedAudit"><input v-model="rollbackConfirm" type="checkbox"> Confirm restoration; this creates a new revision and preserves the audit history.</label>
      <button v-if="selectedAudit" :disabled="busy || !rollbackConfirm" @click="rollback">Restore selected settings</button>
    </section>
    <button v-if="canManage" type="button" :disabled="busy" @click="load">Refresh settings</button>
  </section>
</template>
