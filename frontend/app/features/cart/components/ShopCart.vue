<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { api, money } from '../../../adapters/http/api'
import { sampleLabel } from '../../../services/sample-label'
import { useSession } from '../../../stores/session'
import { thaiDate } from '../../../services/market'
const session = useSession()
const { locale, t } = useI18n()
const props = withDefaults(defineProps<{ standalone?: boolean; externalBusy?: boolean }>(), { externalBusy: false })
const emit = defineEmits<{
  purchased: []
  'quantity-changed': [quantity: number]
  'cart-mutated': [quantity: number]
  'mutation-busy': [busy: boolean]
}>()
interface Item { id: number; name: string; price: number; quantity: number; stock: number; state?: string; is_sample?: boolean }
interface Quote { quote_hash: string; subtotal: number; discount: number; fee?: number; total: number; coupon: string; items: Item[] }
const feeLabels: Record<string, string> = {
  ar: 'رسوم الدفع', de: 'Gebühr', en: 'Checkout fee', es: 'Cargo de pago', fr: 'Frais de paiement',
  id: 'Biaya pembayaran', ja: '決済手数料', ko: '결제 수수료', ms: 'Yuran pembayaran', pt: 'Taxa de pagamento',
  th: 'ค่าธรรมเนียมชำระเงิน', vi: 'Phí thanh toán', 'zh-hans': '结账费用', 'zh-hant': '結帳費用',
}
const feeLabel = computed(() => feeLabels[locale.value] ?? feeLabels.th)
const items = ref<Item[]>([])
const initialLoading = ref(true)
const coupon = ref('')
const quote = ref<Quote>()
const busy = ref(false)
const error = ref<{ message: string } | { key: 'priceChanged' | 'stockChanged' }>()
const status = ref<{ orderId: number } | { heldWallet: boolean }>()
let checkoutRequestId = crypto.randomUUID()
let reservationRequest: { id: string; deadline?: number; reserveWallet?: boolean } = { id: crypto.randomUUID() }
const reservationExpires = ref<string | null>(null)
const stockHoldExpired = ref(false)
const reserveWallet = ref(false)
const heldCredit = ref(0)
const errorMessage = computed(() => {
  const failure = error.value
  if (!failure) return ''
  return 'key' in failure ? t(`shopCart.${failure.key}`) : failure.message
})
const statusMessage = computed(() => {
  const outcome = status.value
  if (!outcome) return ''
  if ('orderId' in outcome) return t('shopCart.paymentSuccess', { id: outcome.orderId })
  if (!reservationExpires.value) return ''
  return t(outcome.heldWallet ? 'shopCart.walletAndStockReserved' : 'shopCart.stockReserved')
})
const checkoutBalance = computed(() => (session.account?.balance ?? 0) + heldCredit.value)
const cartQuantity = computed(() => items.value.reduce((total, item) => total + item.quantity, 0))
const controlsBusy = computed(() => busy.value || props.externalBusy)
const changedCartQuantity = ref<number | null>(null)
const formattedChangedCartQuantity = computed(() => changedCartQuantity.value === null
  ? '' : new Intl.NumberFormat(locale.value).format(changedCartQuantity.value))
const reviewedPrices = ref(new Map<number, number>())

watch(reservationExpires, (deadline, _previous, onCleanup) => {
  if (!deadline) return
  const delay = Date.parse(deadline) - Date.now()
  if (!Number.isFinite(delay)) {
    reservationExpires.value = null
    return
  }
  // The deadline is display-only. The server settles holds and revalidates checkout.
  const expire = () => {
    reservationExpires.value = null
    stockHoldExpired.value = true
  }
  if (delay <= 0) {
    expire()
    return
  }
  stockHoldExpired.value = false
  const timer = window.setTimeout(expire, delay)
  onCleanup(() => window.clearTimeout(timer))
})

async function load() {
  const cart = await api<{ items: Item[]; reservation_expires?: string | null; wallet_hold: { amount: number } | null }>('shop/cart')
  if (quote.value) {
    for (const item of cart.items) {
      if (reviewedPrices.value.get(item.id) !== undefined && reviewedPrices.value.get(item.id) !== item.price) {
        error.value = { key: 'priceChanged' }
        quote.value = undefined
        break
      }
      if (item.stock < item.quantity || item.state === 'archived') {
        error.value = { key: 'stockChanged' }
        quote.value = undefined
        break
      }
    }
  }
  items.value = cart.items
  emit('quantity-changed', cartQuantity.value)
  reservationExpires.value = cart.reservation_expires ?? null
  heldCredit.value = cart.wallet_hold?.amount ?? 0
}
onMounted(() => load()
  .catch(failure => { error.value = { message: (failure as Error).message } })
  .finally(() => { initialLoading.value = false }))
async function act(action: () => Promise<unknown>) {
  if (controlsBusy.value) return
  busy.value = true; emit('mutation-busy', true); error.value = undefined; status.value = undefined
  try { await action() } catch (failure) { error.value = { message: (failure as Error).message } }
  finally { busy.value = false; emit('mutation-busy', false) }
}
async function quantity(id: number, amount: number) {
  await act(async () => {
    await api('shop/cart/' + id, { body: { quantity: amount }, csrf: session.account?.csrf })
    stockHoldExpired.value = false
    quote.value = undefined; await load()
    if (props.standalone) changedCartQuantity.value = cartQuantity.value
    else emit('cart-mutated', cartQuantity.value)
    await session.refresh()
  })
}
async function review() {
  await act(async () => {
    quote.value = await api<Quote>('shop/cart-quote', { body: { coupon: coupon.value }, csrf: session.account?.csrf })
    reviewedPrices.value = new Map(quote.value.items.map(item => [item.id, item.price]))
    checkoutRequestId = crypto.randomUUID()
    reservationRequest = { id: crypto.randomUUID() }
  })
}
async function checkout() {
  if (!quote.value) return
  await act(async () => {
    const result = await api<{ id: number }>('shop/cart-checkout', { body: {
      expected_total: quote.value!.total, quote_hash: quote.value!.quote_hash,
      coupon: quote.value!.coupon, request_id: checkoutRequestId,
    }, csrf: session.account?.csrf })
    status.value = { orderId: result.id }
    reservationExpires.value = null
    stockHoldExpired.value = false
    quote.value = undefined; await load(); await session.refresh(); emit('purchased')
  })
}
async function reserve() {
  if (!quote.value) return
  await act(async () => {
    const heldWallet = reserveWallet.value
    // Keep retries bound to the exact payload after an ambiguous response. A changed
    // wallet choice is a new explicit intent, and an expired confirmed hold is renewed.
    if ((reservationRequest.reserveWallet !== undefined && reservationRequest.reserveWallet !== heldWallet)
      || (reservationRequest.deadline !== undefined && reservationRequest.deadline <= Date.now())) {
      reservationRequest = { id: crypto.randomUUID(), reserveWallet: heldWallet }
    } else if (reservationRequest.reserveWallet === undefined) {
      reservationRequest.reserveWallet = heldWallet
    }
    const result = await api<{ expires_at: string }>('shop/cart-reserve', { body: {
      expected_total: quote.value!.total, quote_hash: quote.value!.quote_hash,
      coupon: quote.value!.coupon, request_id: reservationRequest.id, reserve_wallet: heldWallet,
    }, csrf: session.account?.csrf })
    reservationRequest.deadline = Date.parse(result.expires_at)
    reservationExpires.value = result.expires_at
    await load(); await session.refresh()
    status.value = { heldWallet }
  })
}
</script>
<template>
  <div v-if="standalone" class="page-heading"><h1>{{ $t('customer.cart') }}</h1></div>
  <section class="surface cart-panel space-y-4" aria-labelledby="cart-title">
    <h2 id="cart-title">{{ $t('ui.cart') }} · {{ $t('common.testWallet') }}</h2>
    <p v-if="standalone" class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-test="cart-count-status">
      <template v-if="changedCartQuantity !== null">{{ $t('ui.cart') }} {{ formattedChangedCartQuantity }}</template>
    </p>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <p v-if="statusMessage" role="status">{{ statusMessage }} <LocaleLink v-if="status && 'orderId' in status" to="/purchases">{{ $t('shopCart.002') }}</LocaleLink></p>
    <p v-if="initialLoading" role="status" aria-live="polite" data-test="cart-load-status">{{ $t('customer.loading') }}</p>
    <p v-else-if="!items.length && !errorMessage">{{ $t('ui.emptyCart') }}</p>
    <p v-if="reservationExpires || stockHoldExpired" role="status" aria-atomic="true" data-test="cart-stock-hold-status">
      <template v-if="reservationExpires">{{ $t('shopCart.003') }} {{ thaiDate(reservationExpires) }} {{ $t('shopCart.004') }}</template>
      <template v-else-if="stockHoldExpired">{{ $t('shopCart.stockHoldExpired') }}</template>
    </p>
    <p v-if="heldCredit" data-test="cart-held-test-credit">
      {{ $t(reservationExpires ? 'shopCart.heldTestCredit' : 'shopCart.lastReportedHeldTestCredit', { amount: money(heldCredit) }) }}
    </p>
    <article v-for="item in items" :key="item.id" class="cart-item">
      <div class="cart-item-info"><h3>{{ item.name }}</h3><span v-if="item.is_sample" class="sample-label">{{ sampleLabel(locale) }}</span><p><bdi class="cart-price">{{ money(item.price) }}</bdi> × <bdi>{{ item.quantity }}</bdi> · {{ $t('ui.stock') }} <bdi>{{ item.stock }}</bdi> <span v-if="item.state && item.state !== 'published'">· {{ $t('assetManager.007') }} {{ item.state }}</span></p></div>
      <div class="cart-actions"><button :disabled="controlsBusy || item.quantity <= 1" :aria-label="$t('shopCart.005') + ' ' + item.name" @click="quantity(item.id, item.quantity - 1)">−</button><button :disabled="controlsBusy || cartQuantity >= 20" :aria-label="$t('shopCart.006') + ' ' + item.name" @click="quantity(item.id, item.quantity + 1)">+</button><button :disabled="controlsBusy" @click="quantity(item.id, 0)">{{ $t('ui.remove') }}</button></div>
    </article>
    <template v-if="items.length">
      <label>{{ $t('ui.coupon') }}<input v-model="coupon" maxlength="40" @input="quote = undefined"></label>
      <p>{{ $t('shopCart.007') }}</p>
      <button :disabled="controlsBusy" @click="review">{{ $t('shopCart.008') }}</button>
      <div v-if="quote" class="surface cart-quote space-y-3"><p class="quote-prices">{{ $t('shopCart.009') }} <bdi>{{ money(quote.subtotal) }}</bdi> · {{ $t('shopCart.010') }} <bdi>{{ money(quote.discount) }}</bdi><template v-if="quote.fee"> · {{ feeLabel }} <bdi>{{ money(quote.fee) }}</bdi></template> · {{ $t('shopCart.011') }} <bdi>{{ money(quote.total) }}</bdi></p>
        <p v-if="items.some(item => item.stock < item.quantity)" role="alert">{{ $t('shopCart.012') }}</p>
        <p>{{ $t('shopCart.013') }}</p>
        <label class="inline-choice"><input v-model="reserveWallet" type="checkbox" :disabled="controlsBusy">{{ $t('shopCart.reserveTestCredit') }}</label>
        <button :disabled="controlsBusy" @click="reserve">{{ $t('shopCart.014') }}</button>
        <button class="primary" :disabled="controlsBusy || quote.total > checkoutBalance" @click="checkout">{{ $t('shopCart.015') }}</button>
        <p v-if="quote.total > checkoutBalance">{{ $t('shopCart.016') }}</p>
      </div>
    </template>
  </section>
</template>

<style scoped>
.cart-panel, .cart-item, .cart-item-info { min-inline-size: 0; }
.cart-item { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: var(--space-grid); padding-block: var(--space-grid); border-block-end: 1px solid var(--border); }
.cart-item h3, .cart-item p { margin: 0; overflow-wrap: anywhere; }
.cart-item p { color: var(--secondary); }
.sample-label { color: var(--secondary); font-size: .875rem; }
.cart-price, .quote-prices bdi { white-space: nowrap; unicode-bidi: isolate; }
.cart-actions { display: flex; flex-wrap: wrap; gap: .35rem; }
.cart-actions button { min-inline-size: var(--touch-control); min-block-size: var(--touch-control); padding-inline: .65rem; }
.cart-quote { min-inline-size: 0; overflow-wrap: anywhere; }
.cart-panel > button, .cart-quote > button { min-block-size: var(--touch-control); }
input { max-inline-size: 100%; min-block-size: var(--touch-control); }
@media (max-width: 480px) {
  .cart-item { grid-template-columns: minmax(0, 1fr); align-items: start; }
  .cart-actions { display: grid; grid-template-columns: repeat(2, minmax(var(--touch-control), 1fr)); }
  .cart-actions button:last-child { grid-column: 1 / -1; }
}
</style>
