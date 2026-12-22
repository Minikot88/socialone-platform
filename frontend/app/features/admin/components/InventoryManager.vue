<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'
import { thaiDate } from '../../../services/market'
import { useSession } from '../../../stores/session'
const props = defineProps<{ productId: number }>()
const session = useSession()
const { t, locale } = useI18n()
interface InventoryRow {
  id: number
  order_id: number | null
  withdrawn: boolean
  reserved: boolean
  withdrawal_reason: string | null
  withdrawal_actor_id: number | null
  withdrawn_at: string | null
}
const rows = ref<InventoryRow[]>([])
const reason = ref('')
const error = ref('')
const busy = ref(false)
let selectionVersion = 0

async function load(productId: number, version: number) {
  try {
    const result = await api<{ inventory: InventoryRow[] }>(`shop/staff/inventory/${productId}?include_withdrawal_audit=true`)
    if (version === selectionVersion) rows.value = result.inventory
  } catch (failure) {
    if (version === selectionVersion) error.value = (failure as Error).message
  }
}

watch(() => props.productId, productId => {
  selectionVersion += 1
  rows.value = []
  error.value = ''
  reason.value = ''
  busy.value = false
  void load(productId, selectionVersion)
}, { immediate: true, flush: 'sync' })

async function withdraw(id: number) {
  if (busy.value || reason.value.trim().length < 5) return
  const productId = props.productId
  const version = selectionVersion
  busy.value = true
  error.value = ''
  try {
    await api('shop/staff/inventory/' + id + '/withdraw', {
      body: { request_id: crypto.randomUUID(), reason: reason.value },
      csrf: session.account?.csrf,
    })
    if (version === selectionVersion) await load(productId, version)
  } catch (failure) {
    if (version === selectionVersion) error.value = (failure as Error).message
  } finally {
    if (version === selectionVersion) busy.value = false
  }
}
</script>

<template>
  <section class="surface space-y-3" :lang="locale">
    <h3>{{ t('admin.stockTitle') }} #{{ productId }}</h3>
    <p>{{ t('admin.stockHelp') }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <label>{{ t('admin.stockReason') }}<input v-model="reason" minlength="5" maxlength="1000"></label>
    <div class="inventory-table">
      <div v-for="row in rows" :key="row.id" class="section-heading">
        <div>
          <span>#{{ row.id }} · {{ t('admin.' + (row.withdrawn ? 'withdrawn' : row.order_id ? 'delivered' : row.reserved ? 'reserved' : 'available')) }}</span>
          <p v-if="row.withdrawal_reason && row.withdrawal_actor_id !== null && row.withdrawn_at" class="text-sm">
            {{ t('admin.withdrawalAudit') }}: {{ row.withdrawal_reason }} ·
            {{ t('admin.withdrawalActor') }} #{{ row.withdrawal_actor_id }} ·
            <time :datetime="row.withdrawn_at">{{ thaiDate(row.withdrawn_at) }}</time>
          </p>
        </div>
        <button v-if="!row.withdrawn && !row.order_id" :disabled="busy || row.reserved || reason.trim().length < 5" @click="withdraw(row.id)">
          {{ t('admin.withdraw') }}
        </button>
      </div>
    </div>
  </section>
</template>
