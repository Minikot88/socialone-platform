<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import AdminWorkspace from '~/components/AdminWorkspace.vue'

type Market = {
  id: string; name: string; code: string; active: boolean; updated_at: string
  currency_code: string; locale: string; country_code: string | null; published_count: number
}
const { $api } = useNuxtApp()
const { locale } = useI18n()
const local = useLocalePath()
const t = (th: string, en: string) => locale.value === 'en' ? en : th
const markets = ref<Market[]>([])
const state = ref<'loading' | 'ready' | 'saving' | 'login' | 'denied' | 'failed' | 'conflict' | 'uncertain'>('loading')
const saved = ref(false)
const feedback = ref<HTMLElement>()
const busy = computed(() => ['loading', 'saving'].includes(state.value))
const blocked = (market: Market) => !market.active && market.published_count > 0
function fail(error: unknown, writing: boolean) {
  const status = error instanceof ApiRequestError ? error.status : 0
  markets.value = []
  state.value = status === 401 ? 'login' : status === 403 ? 'denied'
    : !writing ? 'failed' : [404, 409].includes(status) ? 'conflict' : 'uncertain'
}
async function load(receipt?: Market) {
  state.value = 'loading'
  saved.value = false
  markets.value = []
  try {
    const rows = await $api.getJson<Market[]>('v1/catalog/admin/markets', { cache: 'no-store' })
    if (!Array.isArray(rows) || rows.some(m => !/^[0-9a-f-]{36}$/i.test(m.id) || typeof m.active !== 'boolean'
      || !Number.isInteger(m.published_count) || m.published_count < 0 || !Number.isFinite(Date.parse(m.updated_at)))) throw new Error()
    if (receipt && !rows.some(m => m.id === receipt.id && m.active === receipt.active && m.updated_at === receipt.updated_at)) throw new Error()
    markets.value = rows
    state.value = 'ready'
    saved.value = !!receipt
  } catch (error) {
    fail(error, !!receipt)
  }
}
onMounted(() => load())
async function toggle(market: Market) {
  if (state.value !== 'ready' || blocked(market)) return
  const message = market.active
    ? t('ปิดตลาดและซ่อนสินค้าทั้งหมดในตลาดนี้หรือไม่', 'Close this market and hide its products?')
    : t('เปิดตลาดนี้บนหน้าร้านหรือไม่ สินค้าฉบับร่างจะยังไม่เผยแพร่', 'Open this market on the storefront? Drafts will stay private.')
  if (!window.confirm(market.name + ' · ' + message)) return
  state.value = 'saving'
  saved.value = false
  const body = { active: !market.active, expected_updated_at: market.updated_at }
  try {
    const receipt = await $api.patchJson<typeof body, Market>('v1/catalog/markets/' + market.id, body)
    if (receipt.id !== market.id || receipt.active !== body.active ||
        !(Date.parse(receipt.updated_at) > Date.parse(market.updated_at))) throw new Error()
    await load(receipt)
  } catch (error) {
    fail(error, true)
  }
  await nextTick()
  feedback.value?.focus()
}
</script>

<template>
  <AdminWorkspace>
    <main class="market-admin">
      <NuxtLink :to="local('/admin/catalog')">← {{ t('สินค้า', 'Catalog') }}</NuxtLink>
      <h1>{{ t('จัดการตลาด', 'Manage markets') }}</h1>
      <p>{{ t('การปิดตลาดจะซ่อนสินค้า ก่อนเปิดตลาดอีกครั้งต้องถอนการเผยแพร่รายการเดิม แล้วตรวจเกณฑ์ใหม่ทีละสินค้า', 'Closing a market hides its products. Withdraw existing listings before reopening, then review each product for publication.') }}</p>
      <div ref="feedback" role="status" tabindex="-1">
        <span v-if="busy">{{ t('กำลังตรวจสอบ…', 'Checking…') }}</span>
        <span v-else-if="saved">{{ t('ยืนยันสถานะใหม่แล้ว', 'Market status verified.') }}</span>
        <NuxtLink v-else-if="state === 'login'" :to="local('/auth/login')">{{ t('เข้าสู่ระบบ', 'Sign in') }}</NuxtLink>
        <span v-else-if="state === 'denied'">{{ t('ไม่มีสิทธิ์จัดการตลาด', 'Market management access denied.') }}</span>
        <span v-else-if="state === 'failed'">{{ t('โหลดตลาดไม่สำเร็จ', 'Could not load markets.') }}</span>
        <span v-else-if="state === 'conflict'">{{ t('ข้อมูลเปลี่ยนหรือยังไม่ผ่านเกณฑ์ ตรวจสอบตลาดและข้อมูลอ้างอิงอีกครั้ง', 'Market changed or blocked. Check listings, language, country and currency.') }}</span>
        <span v-else-if="state === 'uncertain'">{{ t('ยังยืนยันผลไม่ได้ โหลดใหม่ก่อนทำต่อ', 'Update unconfirmed. Reload to check before continuing.') }}</span>
        <span v-else-if="!markets.length">{{ t('ยังไม่มีตลาด', 'No markets configured.') }}</span>
      </div>
      <button type="button" class="button-secondary" :disabled="busy" @click="load()">{{ t('โหลดใหม่', 'Reload') }}</button>
      <article v-for="market in markets" :key="market.id">
        <div>
          <h2>{{ market.name }} · {{ market.code }}</h2>
          <p>{{ market.locale }} · {{ market.country_code ?? '—' }} · {{ market.currency_code }}</p>
          <p>{{ market.active ? t('เปิดอยู่', 'Open') : t('ปิดอยู่', 'Closed') }} · {{ t('รายการที่มีสถานะเผยแพร่', 'Published listings') }} {{ market.published_count }}</p>
          <p v-if="blocked(market)">{{ t('ถอนการเผยแพร่สินค้าก่อนเปิดตลาด', 'Withdraw these listings before reopening.') }}</p>
        </div>
        <button type="button" class="button-secondary" :disabled="busy || blocked(market)" @click="toggle(market)">
          {{ market.active ? t('ปิดตลาด', 'Close market') : t('เปิดตลาด', 'Open market') }}
        </button>
      </article>
    </main>
  </AdminWorkspace>
</template>

<style scoped>
.market-admin { display: grid; gap: 14px; min-width: 0; overflow-wrap: anywhere; }
.market-admin > button { justify-self: start; }
article { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 18px; border-radius: 14px; border: 1px solid var(--border); background: var(--surface); }
h1, h2, p { margin: 0; }
h2 { font-size: 1.1rem; }
p { color: var(--muted); }
</style>
