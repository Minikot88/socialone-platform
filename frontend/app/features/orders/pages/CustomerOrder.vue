<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { api, money } from '../../../adapters/http/api'
import { thaiDate } from '../../../services/market'
import { useSession } from '../../../stores/session'

interface Tracking {
  order: { name: string; reference: string; amount: number; status: string; created: string }
  details: { uid?: string; target?: string; cancel?: number; refill?: number; refill_status?: string }
  events: { status: string; created: string }[]
}
const route = useRoute()
const session = useSession()
const { t, te } = useI18n()
const tracking = ref<Tracking>()
const busy = ref(false)
const error = ref('')
const status = ref('')
const confirmCancel = ref(false)
const cancelPrompt = ref<HTMLParagraphElement>()
const cancelTrigger = ref<HTMLButtonElement>()
const checkStatus = ref<HTMLButtonElement>()

watch(confirmCancel, open => {
  if (open) cancelPrompt.value?.focus()
  else (cancelTrigger.value ?? checkStatus.value)?.focus()
}, { flush: 'post' })

const kind = String(route.params.kind)
const reference = String(route.params.id)
const label = (value: string) => te('customer.' + value, 'th') ? t('customer.' + value) : value
async function load(action?: 'cancel' | 'refill') {
  if (busy.value) return
  busy.value = true; error.value = ''; status.value = ''
  try {
    if (action) {
      await api('order-action', { body: { order_id: Number(reference), action }, csrf: session.account?.csrf })
      await session.refresh()
      status.value = t('customer.saved')
    }
    tracking.value = await api<Tracking>('customer/orders/' + kind + '/' + reference)
    confirmCancel.value = false
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
onMounted(() => load())
</script>

<template>
  <div class="page-heading customer-order-heading"><LocaleLink to="/history">{{ t('customer.history') }}</LocaleLink><h1>{{ tracking?.order.name || t('customer.details') }}</h1></div>
  <p v-if="error" role="alert">{{ error }}</p><p v-if="status" role="status">{{ status }}</p>
  <button v-if="!tracking" :disabled="busy" @click="load()">{{ t('customer.checkStatus') }}</button>
  <template v-if="tracking">
    <section class="surface space-y-3 customer-order-receipt" :aria-busy="busy">
      <div class="section-heading customer-order-summary"><div><p class="customer-order-kicker">{{ t('customer.details') }}</p><h2>#{{ reference }} · {{ money(tracking.order.amount) }}</h2></div><p class="customer-status customer-order-status">{{ label(tracking.order.status) }}</p></div>
      <p>{{ thaiDate(tracking.order.created) }}</p>
      <p v-if="tracking.details.uid">UID {{ tracking.details.uid }}</p>
      <p v-if="tracking.details.target" class="customer-reference">{{ tracking.details.target }}</p>
      <p v-if="tracking.details.refill_status">{{ t('customer.refillStatus') }} · {{ label(tracking.details.refill_status) }}</p>
      <div class="button-row">
        <button ref="checkStatus" :disabled="busy" @click="load()">{{ t('customer.checkStatus') }}</button>
        <a :href="'/api/v1/customer/history/orders/statement?kind=' + kind + '&reference=' + reference">{{ t('customer.csv') }}</a>
        <button v-if="tracking.order.status === 'pending' && tracking.details.cancel && !confirmCancel" ref="cancelTrigger" :disabled="busy" @click="confirmCancel = true">{{ t('customer.cancelOrder') }}</button>
        <button v-if="tracking.order.status === 'completed' && tracking.details.refill && !tracking.details.refill_status" :disabled="busy" @click="load('refill')">{{ t('customer.refill') }}</button>
        <LocaleLink v-if="kind === 'shop'" to="/purchases">{{ t('customer.purchases') }}</LocaleLink>
        <LocaleLink :to="{ path: '/support', query: { kind, order: reference } }">{{ t('customer.supportOrder') }}</LocaleLink>
      </div>
      <div v-if="confirmCancel" class="space-y-3">
        <p ref="cancelPrompt" tabindex="-1">{{ t('customer.cancelledConfirm') }}</p>
        <div class="button-row"><button :disabled="busy" @click="load('cancel')">{{ t('customer.cancelOrder') }}</button><button :disabled="busy" @click="confirmCancel = false">{{ t('customer.previous') }}</button></div>
      </div>
    </section>
    <section class="surface space-y-3 customer-order-timeline"><h2>{{ t('customer.timeline') }}</h2>
      <p v-if="!tracking.events.length">{{ t('customer.empty') }}</p>
      <ol v-else class="customer-list"><li v-for="(event, index) in tracking.events" :key="index"><strong>{{ label(event.status) }}</strong><time :datetime="event.created">{{ thaiDate(event.created) }}</time></li></ol>
    </section>
  </template>
</template>

<style scoped>
.customer-order-heading, .customer-order-receipt, .customer-order-timeline { overflow-wrap: anywhere; }
.customer-order-heading a { display: inline-flex; align-items: center; min-block-size: var(--control-min-size); min-inline-size: var(--control-min-size); }
.customer-order-receipt { border-block-start: 3px solid var(--electric); background: radial-gradient(ellipse at 100% 0, var(--electric-glow), transparent 56%), var(--surface-raised); }
.customer-order-summary { align-items: center; flex-wrap: wrap; gap: var(--space-grid); }
.customer-order-summary > div { min-inline-size: 0; }
.customer-order-summary h2 { margin: .2rem 0; font-size: clamp(1.1rem, 2.5vw, 1.55rem); overflow-wrap: anywhere; }
.customer-order-kicker { margin: 0; color: var(--secondary); font-size: .78rem; font-weight: 750; letter-spacing: .06em; text-transform: uppercase; }
.customer-order-status { max-inline-size: 100%; margin: 0; padding: .3rem .65rem; border: 1px solid color-mix(in srgb, var(--electric), var(--border) 58%); border-radius: var(--radius-control); color: var(--electric-strong); background: var(--electric-glow); }
.customer-order-receipt > p { color: var(--secondary); }
.customer-order-receipt .button-row { gap: .45rem; }
.customer-order-receipt .button-row > * { min-block-size: var(--control-min-size); min-inline-size: var(--control-min-size); max-inline-size: 100%; display: inline-flex; align-items: center; justify-content: center; padding: .35rem .65rem; border-radius: var(--radius-control); font-weight: 700; text-align: center; }
.customer-order-receipt .button-row a { border: 1px solid var(--border); text-decoration: none; }
.customer-order-receipt a:focus-visible, .customer-order-receipt button:focus-visible { outline: 3px solid var(--electric); outline-offset: 2px; }
.customer-order-timeline { border-inline-start: 3px solid var(--cyber-cyan); }
.customer-order-timeline h2 { margin: 0; }
.customer-order-timeline li { gap: .4rem var(--space-grid); padding-block: .5rem; }
.customer-order-timeline time { color: var(--secondary); font-size: .86rem; }
@media (max-width: 560px) {
  .customer-order-receipt .button-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 7rem), 1fr)); align-items: stretch; }
}
</style>
