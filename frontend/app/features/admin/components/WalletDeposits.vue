<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { api, money } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'

interface Deposit {
  reference: string
  can_verify: boolean
  amount: number
  method: string
  status: 'creating' | 'pending' | 'expired' | 'failed' | 'paid' | 'review' | 'refunded'
  expires_at: string | null
  qr_url: string | null
  authorize_url: string | null
  refund_status: 'review' | 'confirmed' | 'pending' | null
  receipt: { number: string; issued_at: string; paid_at: string | null; late: boolean } | null
}

type History = { items: Deposit[]; methods: { id: string; label: string }[]; next_before: string | null }
const labels: Record<Deposit['status'], string> = {
  creating: 'กำลังสร้างรายการ',
  pending: 'รอชำระ',
  expired: 'หมดอายุ',
  failed: 'ชำระไม่สำเร็จ',
  paid: 'เพิ่มเครดิต TEST แล้ว',
  review: 'รอตรวจสอบโดยเจ้าหน้าที่',
  refunded: 'คืนเงิน TEST แล้ว',
}
const session = useSession()
const props = defineProps<{ reference?: string }>()
const methods = ref<History['methods']>([])
const items = ref<Deposit[]>([])
const next = ref<string | null>(null)
const amount = ref<number | ''>(100)
const method = ref('')
const busy = ref(true)
const loaded = ref(false)
const error = ref('')
const invalidAmount = ref(false)
const pendingRequest = ref<{ amount: number; method: string; request_id: string }>()
const methodAvailable = computed(() => methods.value.some(option => option.id === (pendingRequest.value?.method ?? method.value)))
const balanceRefreshReference = ref('')
const now = ref(Date.now())
let timer: number | undefined

function status(item: Deposit) {
  return item.status === 'pending' && item.expires_at && Date.parse(item.expires_at) <= now.value
    ? 'expired' : item.status
}

function update(item: Deposit) {
  const index = items.value.findIndex(row => row.reference === item.reference)
  if (index === -1) items.value.unshift(item)
  else items.value[index] = item
}

async function load(older = false) {
  const page = older && next.value ? '?before=' + encodeURIComponent(next.value) : ''
  const result = await api<History>('wallet/deposits' + page)
  items.value = older ? [...items.value, ...result.items.filter(item => !items.value.some(existing => existing.reference === item.reference))] : result.items
  next.value = result.next_before
  methods.value = result.methods
  if (!pendingRequest.value && !result.methods.some(option => option.id === method.value)) {
    method.value = result.methods[0]?.id ?? ''
  }
  loaded.value = true
  if (!older && props.reference) {
    const selected = await api<Deposit>('wallet/deposits/' + encodeURIComponent(props.reference))
    items.value = [selected, ...items.value.filter(item => item.reference !== selected.reference)]
  }
}

async function run(action: () => Promise<void>) {
  busy.value = true
  error.value = ''
  invalidAmount.value = false
  try { await action() }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}

function create() {
  const account = session.account
  if (busy.value || !account || !methodAvailable.value) return
  const retrying = Boolean(pendingRequest.value)
  if (!pendingRequest.value) {
    const satang = Math.round(Number(amount.value) * 100)
    if (satang < 2000 || satang > 1_000_000 || satang / 100 !== amount.value) {
      error.value = ''
      invalidAmount.value = true
      return
    }
    pendingRequest.value = { amount: satang, method: method.value, request_id: crypto.randomUUID() }
  }
  const body = pendingRequest.value
  void run(async () => {
    let result: Deposit
    try {
      result = await api<Deposit>('wallet/deposits', {
        body, csrf: account.csrf,
      })
    } catch (failure) {
      // A validation response can rule out the first attempt only. A later
      // rejection does not settle any earlier request that timed out.
      if (!retrying && (failure as { status: number }).status === 422) pendingRequest.value = undefined
      // A request can exist even when the upstream call or browser timed out.
      await load().catch(() => {})
      throw failure
    }
    update(result)
    pendingRequest.value = undefined
    if (result.status === 'paid' || result.status === 'refunded') {
      balanceRefreshReference.value = result.reference
      await refreshBalance()
    }
  })
}

function verify(item: Deposit) {
  const account = session.account
  if (busy.value || !account || (balanceRefreshReference.value ? balanceRefreshReference.value !== item.reference : !item.can_verify)) return
  void run(async () => {
    if (!balanceRefreshReference.value) {
      update(await api<Deposit>('wallet/deposits/' + encodeURIComponent(item.reference) + '/verify', {
        body: {}, csrf: account.csrf,
      }))
      balanceRefreshReference.value = item.reference
    }
    await refreshBalance()
  })
}

async function refreshBalance() {
  await session.refresh()
  balanceRefreshReference.value = ''
  emit('balance-changed')
}

const emit = defineEmits<{ 'balance-changed': [] }>()

onMounted(() => {
  timer = window.setInterval(() => { now.value = Date.now() }, 1000)
  void run(() => load())
})
onUnmounted(() => window.clearInterval(timer))
</script>

<template>
  <section class="wallet-deposits space-y-4 border-t pt-4">
    <h3>{{ $t('walletDeposits.001') }}</h3>
    <p>{{ $t('walletDeposits.002') }}</p>
    <p v-if="loaded && (!methods.length || (pendingRequest && !methodAvailable))">{{ $t('walletDeposits.003') }}</p>
    <form v-if="methods.length || pendingRequest" class="wallet-deposit-form" @submit.prevent="create">
      <label>{{ $t('providerCatalog.032') }}<input v-model.number="amount" type="number" min="20" max="10000" step="0.01" required :disabled="busy || Boolean(pendingRequest)" @input="invalidAmount = false"></label>
      <label>{{ $t('walletDeposits.004') }}
        <select v-model="method" :disabled="busy || Boolean(pendingRequest)">
          <option v-if="pendingRequest && !methodAvailable" :value="pendingRequest.method">{{ pendingRequest.method }}</option>
          <option v-for="option in methods" :key="option.id" :value="option.id">{{ option.label }}</option>
        </select>
      </label>
      <button class="primary" type="submit" :disabled="busy || !session.account || !methodAvailable">{{ $t(pendingRequest ? 'customer.retry' : 'walletDeposits.005') }}</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="invalidAmount" role="alert">{{ $t('validation.invalid') }}</p>
    <p role="status" :class="{ 'sr-only': !busy }">{{ busy ? $t(loaded ? 'customer.processing' : 'walletDeposits.006') : '' }}</p>
    <button v-if="error || (pendingRequest && !methodAvailable)" type="button" :disabled="busy" @click="run(() => load())">{{ $t('walletDeposits.007') }}</button>
    <button v-if="balanceRefreshReference && !items.some(item => item.reference === balanceRefreshReference)" type="button" :disabled="busy || !session.account" @click="run(refreshBalance)">{{ $t('customer.refresh') }}</button>
    <article v-for="item in items" :key="item.reference" class="wallet-deposit-item space-y-2 border-t py-3">
      <h4><span class="wallet-deposit-amount">{{ money(item.amount) }}</span><span aria-hidden="true"> · </span>{{ labels[status(item)] }}</h4>
      <p class="break-all">{{ $t('walletDeposits.008') }} {{ item.reference }}</p>
      <p v-if="item.expires_at">{{ $t('walletDeposits.009') }} {{ new Date(item.expires_at).toLocaleString('th-TH') }}</p>
      <img v-if="status(item) === 'pending' && item.qr_url" :src="item.qr_url" :alt="$t('walletDeposits.010')" class="h-44 w-44" referrerpolicy="no-referrer">
      <a v-if="status(item) === 'pending' && item.authorize_url" :href="item.authorize_url" target="_blank" rel="noopener noreferrer">{{ $t('walletDeposits.011') }}</a>
      <p v-if="item.receipt" class="break-all">{{ $t('walletDeposits.012') }} {{ item.receipt.number }} · {{ new Date(item.receipt.issued_at).toLocaleString('th-TH') }}</p>
      <p v-if="item.receipt?.late">{{ $t('walletDeposits.013') }}</p>
      <p v-if="item.refund_status === 'pending'">{{ $t('walletDeposits.014') }}</p>
      <p v-if="item.refund_status === 'review'">{{ $t('walletDeposits.015') }}</p>
      <button v-if="item.can_verify || balanceRefreshReference === item.reference" type="button" :disabled="busy || !session.account || Boolean(balanceRefreshReference && balanceRefreshReference !== item.reference)" @click="verify(item)">{{ $t(balanceRefreshReference === item.reference ? 'customer.refresh' : 'walletDeposits.016') }}</button>
    </article>
    <button v-if="next" type="button" :disabled="busy" @click="run(() => load(true))">{{ $t('walletDeposits.017') }}</button>
  </section>
</template>

<style scoped>
.wallet-deposits { min-inline-size: 0; display: grid; gap: var(--space-grid); overflow-wrap: anywhere; }
.wallet-deposit-form { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-grid); align-items: end; }
.wallet-deposit-form label { display: grid; min-inline-size: 0; gap: .35rem; font-weight: 700; }
.wallet-deposit-form input, .wallet-deposit-form select { box-sizing: border-box; inline-size: 100%; min-inline-size: 0; min-block-size: var(--touch-control); }
.wallet-deposit-form button, .wallet-deposits > button, .wallet-deposit-item button { min-inline-size: var(--touch-control); min-block-size: var(--touch-control); white-space: normal; }
.wallet-deposits a { display: inline-flex; align-items: center; min-block-size: var(--touch-control); }
.wallet-deposit-form :focus-visible, .wallet-deposits :deep(button:focus-visible), .wallet-deposits :deep(a:focus-visible) { outline: 3px solid var(--electric); outline-offset: 2px; }
.wallet-deposit-item { min-inline-size: 0; padding: var(--space-panel); }
.wallet-deposit-item h4 { min-inline-size: 0; margin: 0; overflow-wrap: anywhere; }
.wallet-deposit-amount { font-variant-numeric: tabular-nums; }
.wallet-deposit-item img { max-inline-size: 100%; block-size: auto; object-fit: contain; }
@media (min-width: 40rem) {
  .wallet-deposit-form { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .wallet-deposit-form button { grid-column: 1 / -1; justify-self: start; }
}
</style>
