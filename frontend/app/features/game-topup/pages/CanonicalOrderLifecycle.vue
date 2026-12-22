<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { api, type Game } from '../../../adapters/http/api'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { CreateGameOrderSchema, GameOrderDetailsSchema, GameOrderReviewSchema, type GameOrderDetails, type GameOrderReview } from '@socialone/contracts'

const props = defineProps<{ view: 'review' | 'status' }>()
const route = useRoute()
const router = useRouter()
const { locale } = useI18n()
const th = computed(() => locale.value === 'th')
const fixture = computed(() => typeof document !== 'undefined' && document.documentElement.dataset.fixtures === 'true')
const games = ref<Game[]>([])
const packageId = ref<number>()
const uid = ref('')
const review = ref<GameOrderReview>()
const order = ref<GameOrderDetails>()
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const title = computed(() => {
  if (props.view === 'review') return th.value ? 'ตรวจสอบรายการเติมเกม' : 'Review top-up'
  const labels: Record<GameOrderDetails['state'], string> = {
    review: th.value ? 'ตรวจสอบรายการเติมเกม' : 'Review top-up',
    processing: th.value ? 'กำลังดำเนินการ' : 'Processing',
    success: th.value ? 'เติมเกมสำเร็จ' : 'Top-up complete',
    failed: th.value ? 'เติมเกมไม่สำเร็จ' : 'Top-up failed',
    pending: th.value ? 'รอผลรายการ' : 'Order status unknown',
    unknown: th.value ? 'ยังไม่ทราบผลรายการ' : 'Order status unknown',
  }
  return labels[order.value?.state ?? 'pending']
})
const selectedPackage = computed(() => games.value.flatMap(game => game.packages.map(item => ({ game, item }))).find(row => row.item.id === packageId.value))

async function load() {
  error.value = ''; loading.value = true
  try {
    if (props.view === 'review') {
      const response = await api<{ games: Game[] }>('game-store')
      games.value = response.games.filter(game => game.packages.length)
      packageId.value = games.value[0]?.packages[0]?.id
    } else {
      const id = String(route.params.id ?? '')
      const raw = await api<{ order: Record<string, unknown> }>('game-order-detail?id=' + encodeURIComponent(id))
      const source = raw.order
      const state = source.status === 'success' ? 'success' : source.status === 'failed' || source.status === 'canceled' ? 'failed' : source.status === 'processing' ? 'processing' : 'pending'
      order.value = GameOrderDetailsSchema.parse({ id: String(source.id), state, game_name: source.game_name, package_name: source.package_name,
        player_uid: source.player_uid ?? source.uid, total_minor: source.total_minor ?? source.retail, currency: source.currency ?? 'THB',
        created_at: source.created_at ?? source.created, error: source.error ?? null })
    }
  } catch (failure) { error.value = (failure as Error).message }
  finally { loading.value = false }
}
async function quote() {
  const selected = selectedPackage.value
  if (!selected || saving.value) return
  error.value = ''; saving.value = true
  try {
    const checked = CreateGameOrderSchema.pick({ package_id: true, player_uid: true }).safeParse({ package_id: selected.item.id, player_uid: uid.value })
    if (!checked.success) throw new Error(th.value ? 'กรอก UID ให้ถูกต้องก่อนตรวจสอบรายการ' : 'Enter a valid player UID before reviewing the order.')
    const price = await api<{ total: number }>('game-quote', { body: { package_id: checked.data.package_id, uid: checked.data.player_uid, coupon: '' } })
    review.value = GameOrderReviewSchema.parse({ package_id: selected.item.id, game_name: selected.game.name, package_name: selected.item.name,
      player_uid: uid.value.trim(), total_minor: price.total, currency: 'THB', quote_id: crypto.randomUUID() })
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
}
async function confirm() {
  if (!review.value || saving.value) return
  saving.value = true; error.value = ''
  try {
    const idempotencyKey = crypto.randomUUID()
    const input = CreateGameOrderSchema.parse({ package_id: review.value.package_id, player_uid: review.value.player_uid,
      idempotency_key: idempotencyKey, expected_total_minor: review.value.total_minor })
    const result = await api<{ id: number }>('game-order', { body: { package_id: input.package_id, uid: input.player_uid, coupon: '',
      expected_total: input.expected_total_minor, reference: input.idempotency_key, mode: 'MOCK' } })
    review.value = undefined
    await router.push(`/game-orders/${result.id}`)
  } catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
}
onMounted(load)
</script>

<template>
  <main class="canonical-order page-container">
    <header class="page-heading"><p class="eyebrow">{{ th ? 'เติมเกม' : 'Game top-up' }}</p><h1>{{ title }}</h1></header>
    <p v-if="loading" role="status">{{ th ? 'กำลังโหลดข้อมูลรายการ' : 'Loading order' }}</p>
    <section v-else-if="error" class="surface lifecycle-state" role="alert"><p>{{ error }}</p><button type="button" @click="load">{{ th ? 'ลองอีกครั้ง' : 'Try again' }}</button></section>
    <section v-else-if="view === 'review'" class="surface lifecycle-card">
      <form v-if="!review" @submit.prevent="quote">
        <label>{{ th ? 'เกมและแพ็กเกจ' : 'Game and package' }}<select v-model.number="packageId" required><option v-for="game in games" :key="game.id" disabled>{{ game.name }}</option><option v-for="game in games" :key="'p'+game.id" :value="game.packages[0]?.id">{{ game.name }} · {{ game.packages[0]?.name }}</option></select></label>
        <label>{{ th ? 'UID ผู้เล่น' : 'Player UID' }}<input v-model="uid" required maxlength="80" autocomplete="off"></label>
        <button type="submit" :disabled="saving">{{ th ? 'ตรวจสอบราคา' : 'Review price' }}</button>
      </form>
      <template v-else>
        <dl><dt>{{ th ? 'เกม' : 'Game' }}</dt><dd>{{ review.game_name }}</dd><dt>{{ th ? 'แพ็กเกจ' : 'Package' }}</dt><dd>{{ review.package_name }}</dd><dt>UID</dt><dd>{{ review.player_uid }}</dd><dt>{{ th ? 'ยอดรวม (สตางค์)' : 'Total (minor units)' }}</dt><dd>{{ review.total_minor }}</dd></dl>
        <div class="lifecycle-actions"><button type="button" :disabled="saving" @click="confirm">{{ th ? 'ยืนยันรายการจำลอง' : 'Confirm mock order' }}</button><button type="button" @click="review = undefined">{{ th ? 'แก้ไข' : 'Edit' }}</button></div>
      </template>
      <p v-if="fixture" class="fixture-note">{{ th ? 'Local QA: การยืนยันสร้างรายการทดสอบเท่านั้น' : 'Local QA: confirmation creates a test order only.' }}</p>
    </section>
    <section v-else-if="order" class="surface lifecycle-card" :data-order-state="order.state" aria-live="polite">
      <p class="order-reference">{{ th ? 'รายการ' : 'Order' }} #{{ order.id }}</p><p class="order-state">{{ title }}</p>
      <dl><dt>{{ th ? 'เกม' : 'Game' }}</dt><dd>{{ order.game_name }}</dd><dt>{{ th ? 'แพ็กเกจ' : 'Package' }}</dt><dd>{{ order.package_name }}</dd><dt>UID</dt><dd>{{ order.player_uid }}</dd></dl>
      <p v-if="order.error" role="alert">{{ order.error.message }}</p>
      <p v-if="order.state === 'unknown' || order.state === 'pending'" role="status">{{ th ? 'ยังยืนยันผลไม่ได้ อย่าส่งรายการซ้ำ ตรวจสอบประวัติคำสั่งซื้อ' : 'The outcome is not confirmed. Do not submit again; check order history.' }}</p>
      <p v-if="fixture" class="fixture-note">{{ th ? 'สถานะนี้มาจาก Mock Adapter สำหรับ Local QA' : 'This status is provided by the local QA mock adapter.' }}</p>
      <div class="lifecycle-actions"><button v-if="order.error?.retryable && order.error.outcome_known" type="button" :disabled="saving" @click="load">{{ th ? 'ตรวจสอบสถานะอีกครั้ง' : 'Check status again' }}</button><LocaleLink to="/game-history">{{ th ? 'ประวัติคำสั่งซื้อ' : 'Order history' }}</LocaleLink><LocaleLink to="/support">{{ th ? 'ติดต่อฝ่ายช่วยเหลือ' : 'Contact support' }}</LocaleLink></div>
    </section>
  </main>
</template>

<style scoped>
.canonical-order{display:grid;gap:1rem;padding-block:2rem}.lifecycle-card{display:grid;gap:1rem;padding:clamp(1.25rem,4vw,2rem);max-inline-size:48rem}.lifecycle-card form{display:grid;gap:1rem}.lifecycle-card label{display:grid;gap:.4rem}.lifecycle-card :is(input,select){min-block-size:2.75rem;padding:.6rem;border:1px solid var(--border);border-radius:var(--radius-control);background:var(--surface-raised);color:var(--text);font:inherit}.lifecycle-card button,.lifecycle-actions a{display:inline-flex;min-block-size:2.75rem;align-items:center;justify-content:center;padding:.6rem 1rem;border:1px solid var(--border);border-radius:var(--radius-control);background:var(--electric-strong);color:white;font-weight:700;text-decoration:none}.lifecycle-actions{display:flex;flex-wrap:wrap;gap:.7rem}.lifecycle-card dl{display:grid;grid-template-columns:minmax(7rem,1fr) 2fr;gap:.6rem}.lifecycle-card dt{color:var(--secondary)}.lifecycle-card dd{margin:0;overflow-wrap:anywhere}.fixture-note{color:var(--secondary);font-size:.9rem}.order-state{font-size:1.25rem;font-weight:800}
</style>
