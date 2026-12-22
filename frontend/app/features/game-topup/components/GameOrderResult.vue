<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { api, money, type GameOrder } from '../../../adapters/http/api'
import { CheckCircle2, CircleAlert, Clock3 } from 'lucide-vue-next'
import { thaiDate } from '../../../services/market'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'

const props = defineProps<{ orderId: number }>()
const { t, te } = useI18n()
const order = ref<GameOrder>()
const events = ref<{ status: string; created: string }[]>([])
const busy = ref(false)
const error = ref('')
let revision = 0
const state = computed(() => order.value?.status === 'success' ? 'success'
  : order.value?.status === 'canceled' || order.value?.status === 'cancelled' ? 'failed' : 'pending')
const icon = computed(() => state.value === 'success' ? CheckCircle2 : state.value === 'failed' ? CircleAlert : Clock3)
function label(value: string) {
  const key = 'customer.' + value
  return te(key) || te(key, 'th') ? t(key) : value
}
async function refresh() {
  const current = ++revision
  busy.value = true; error.value = ''
  try {
    const result = await api<{ order: GameOrder; events: typeof events.value }>('game-order-detail?id=' + props.orderId)
    if (current !== revision) return
    if (result.order.id !== props.orderId) throw new Error(t('common.loadError'))
    order.value = result.order; events.value = result.events
  } catch (failure) { if (current === revision) error.value = (failure as Error).message }
  finally { if (current === revision) busy.value = false }
}
onMounted(refresh)
watch(() => props.orderId, () => { order.value = undefined; events.value = []; void refresh() })
</script>

<template>
  <section class="surface order-result" aria-live="polite" :aria-busy="busy">
    <header><component :is="icon" :size="24" aria-hidden="true" /><h2>{{ t('games.005') }} #{{ orderId }}</h2></header>
    <p v-if="busy && !order" role="status">{{ t('customer.loading') }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="order">
      <strong :data-state="state">{{ label(order.status) }}</strong>
      <p>{{ order.game_name }} · {{ order.package_name }} · {{ money(order.retail) }}</p>
      <p>{{ thaiDate(order.created) }}</p>
      <ol v-if="events.length"><li v-for="(event, index) in events" :key="index">{{ label(event.status) }} · {{ thaiDate(event.created) }}</li></ol>
    </template>
    <div class="button-row">
      <button type="button" :disabled="busy" @click="refresh">{{ t('customer.refresh') }}</button>
      <LocaleLink to="/game-history">{{ t('games.005') }}</LocaleLink>
    </div>
  </section>
</template>

<style scoped>
.order-result { display: grid; gap: .7rem; border-inline-start: 3px solid var(--electric); }
.order-result header { display: flex; align-items: center; gap: .6rem; }
.order-result header svg { color: var(--electric-strong); }
.order-result [data-state="failed"] { color: var(--alert); }
.order-result :is(button, a) { min-block-size: var(--touch-control); }
</style>
