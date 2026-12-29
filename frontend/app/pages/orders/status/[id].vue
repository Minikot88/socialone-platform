<script setup lang="ts">
import type { CustomerOrder } from '~/utils/order-history'

const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const { $api } = useNuxtApp()
const id = computed(() => {
  const value = String(route.params.id)
  return /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(value) ? value.toLowerCase() : value
})
const copy = computed(() => locale.value === 'en' ? {
  history: 'Order history', crumb: 'Tracking', title: 'Track order status', loading: 'Loading status…',
  signInPrompt: 'Sign in to track this order.', signIn: 'Sign in', missing: 'Order not found.',
  unavailable: 'Could not load the order status.', retry: 'Try again',
  current: 'Current status', timeline: 'Order status history', actions: 'Order', details: 'Order details', help: 'Get help',
  subtitle: 'Order Status', missingHelp: 'Check your order history or contact support.',
  retryHelp: 'Please try again or contact support.', denied: 'You do not have access to this order.',
} : {
  history: 'ประวัติคำสั่งซื้อ', crumb: 'ติดตามสถานะ', title: 'ติดตามสถานะคำสั่งซื้อ', loading: 'กำลังโหลดสถานะ…',
  signInPrompt: 'เข้าสู่ระบบเพื่อติดตามคำสั่งซื้อ', signIn: 'เข้าสู่ระบบ', missing: 'ไม่พบคำสั่งซื้อ',
  unavailable: 'โหลดสถานะไม่สำเร็จ', retry: 'ลองอีกครั้ง',
  current: 'สถานะปัจจุบัน', timeline: 'ลำดับสถานะคำสั่งซื้อ', actions: 'คำสั่งซื้อ', details: 'รายละเอียดคำสั่งซื้อ', help: 'ขอความช่วยเหลือ',
  subtitle: 'Order Status', missingHelp: 'ตรวจสอบประวัติคำสั่งซื้อหรือติดต่อเจ้าหน้าที่',
  retryHelp: 'กรุณาลองอีกครั้งหรือติดต่อเจ้าหน้าที่', denied: 'บัญชีนี้ไม่มีสิทธิ์ดูคำสั่งซื้อ',
})
const presentations: Record<string, { screen: number; className: string; mark: string }> = {
  processing: { screen: 10, className: 'is-processing', mark: '…' },
  completed: { screen: 11, className: 'is-completed', mark: '✓' },
  failed: { screen: 12, className: 'is-failed', mark: '!' },
}
const { data, status, error, refresh } = await useAsyncData(
  () => 'order-status:' + id.value,
  async () => {
    const requestedId = id.value
    const response = await $api.getMyOrder<CustomerOrder>(requestedId).catch(asNuxtApiError)
    if (response?.id !== requestedId) throw createError({ statusCode: 404 })
    return response
  },
  { server: false, serialize: false },
)
const order = computed(() => status.value === 'success' && data.value?.id === id.value ? data.value : undefined)
const presentation = computed(() => order.value ? presentations[order.value.status] : undefined)
const statusHeading = computed(() => {
  if (!order.value || !presentation.value) return locale.value === 'en' ? copy.value.title : 'สถานะรายการ'
  const titles: Record<string, string> = locale.value === 'en'
    ? { processing: 'Processing status', completed: 'Completed status', failed: 'Failed status' }
    : { processing: 'สถานะกำลังดำเนินการ', completed: 'สถานะสำเร็จ', failed: 'สถานะไม่สำเร็จ' }
  return titles[order.value.status] ?? copy.value.title
})
const loading = computed(() => status.value === 'pending' || status.value === 'idle')
const unavailable = computed(() => error.value?.statusCode === 403 || error.value?.statusCode === 404)
const heading = ref<HTMLHeadingElement>()
const errorPanel = ref<HTMLDivElement>()
const ready = ref(false)
onMounted(() => { ready.value = true })

function entryTime(value: string) {
  return new Date(value).toLocaleString(locale.value === 'en' ? 'en-US' : 'th-TH', {
    dateStyle: 'medium', timeStyle: 'short',
  })
}

async function retryOrder() {
  if (!ready.value || loading.value) return
  const requestedId = id.value
  heading.value?.focus()
  await refresh()
  await nextTick()
  if (id.value === requestedId && error.value && document.activeElement === heading.value) {
    errorPanel.value?.focus()
  }
}
</script>

<template>
  <section class="page-wrap" :lang="locale" :aria-busy="loading" :data-v49-screen-id="presentation?.screen">
    <p class="breadcrumb"><NuxtLink :to="localePath('/')">SocialOne</NuxtLink> / <NuxtLink :to="localePath('/orders')">{{ copy.history }}</NuxtLink> / {{ copy.crumb }}</p>
    <header class="v49-heading"><span class="v49-heading-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h8m-8 4h5"/></svg></span><div><h1 ref="heading" class="page-title" tabindex="-1">{{ statusHeading }}</h1><p>{{ copy.subtitle }}</p></div></header>
    <p v-if="loading" class="status-card status-loading" role="status">{{ copy.loading }}</p>
    <div v-else-if="error" ref="errorPanel" class="status-card status-error" role="alert" tabindex="-1">
      <div class="status-summary">
        <span class="status-marker neutral-marker" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1-1.7 1.5-1.7 3.2m0 3h.01"/></svg>
        </span>
        <h2>{{ error.statusCode === 401 ? copy.signInPrompt : error.statusCode === 403 ? copy.denied : unavailable ? copy.missing : copy.unavailable }}</h2>
        <p v-if="error.statusCode !== 401">{{ unavailable ? copy.missingHelp : copy.retryHelp }}</p>
      </div>
      <nav class="order-status-actions" :aria-label="copy.actions">
        <NuxtLink v-if="error.statusCode === 401" class="button-secondary status-action" :to="localePath({ path: '/auth/login', query: { returnTo: route.path } })">{{ copy.signIn }}</NuxtLink>
        <button v-else-if="!unavailable" type="button" class="button-secondary status-action" :disabled="!ready" @click="retryOrder">{{ copy.retry }}</button>
        <NuxtLink v-if="error.statusCode !== 401" class="button-secondary" :to="localePath('/orders')">{{ copy.history }}</NuxtLink>
        <NuxtLink class="button-secondary" :to="localePath('/support/new')">{{ copy.help }}</NuxtLink>
      </nav>
    </div>
    <article v-else-if="order" class="status-card" :class="presentation?.className" aria-labelledby="order-status-reference">
      <div class="status-summary">
          <span class="status-marker" :class="{ 'neutral-marker': !presentation }" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <template v-if="order.status === 'completed'"><path d="m5 12 4 4L19 6"/></template>
              <template v-else-if="order.status === 'processing'"><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h8m-8 4h5"/></template>
              <template v-else-if="order.status === 'failed'"><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/></template>
              <template v-else><rect x="5" y="4" width="14" height="18" rx="2"/><path d="M8 10h8m-8 4h8"/></template>
            </svg>
          </span>
        <h2 id="order-status-reference">{{ locale === 'en' ? formatOrderStatus(order.status, locale) : order.status === 'processing' ? 'กำลังตรวจสอบรายการ' : order.status === 'completed' ? 'ดำเนินการสำเร็จ' : order.status === 'failed' ? 'ไม่สามารถดำเนินการรายการ' : formatOrderStatus(order.status, locale) }}</h2>
        <p>{{ order.order_number }} · {{ copy.current }}</p>
      </div>
      <ol v-if="order.fromCommerceOrderStatusHistoryOrderId?.length" class="status-history" :aria-label="copy.timeline">
        <li v-for="(entry, index) in order.fromCommerceOrderStatusHistoryOrderId" :key="index">
          <span>{{ formatOrderStatus(entry.new_status, locale) }}</span>
          <time :datetime="entry.created_at">{{ entryTime(entry.created_at) }}</time>
        </li>
      </ol>
      <nav class="order-status-actions" :aria-label="copy.actions">
        <NuxtLink
          :class="order.status === 'failed' ? 'button-secondary' : 'button-secondary status-action'"
          :to="localePath('/orders/' + encodeURIComponent(order.id))"
        >{{ copy.details }}</NuxtLink>
        <NuxtLink class="button-secondary" :to="localePath('/orders')">{{ copy.history }}</NuxtLink>
        <NuxtLink class="button-secondary" :to="localePath('/support/new')">{{ copy.help }}</NuxtLink>
      </nav>
    </article>
  </section>
</template>

<style scoped>
.status-heading { margin-bottom: 12px; padding: 14px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface-soft); }
.status-heading h1 { margin: 0; font-size: clamp(1.2rem, 4vw, 1.65rem); }
.status-error { flex-wrap: wrap; }
.status-card { max-width: 680px; padding: 16px; border: 1px solid var(--border); border-radius: 11px; background: var(--surface); overflow-wrap: anywhere; }
.status-summary { display: grid; justify-items: center; gap: 8px; text-align: center; }
.status-summary h2 { min-width: 0; max-width: 100%; margin: 0; font-size: 1.15rem; }
.status-summary p { margin: 0; color: var(--muted); }
.status-summary strong { color: var(--text); }
.status-marker { width: 48px; min-height: 48px; display: grid; place-items: center; border: 1px solid currentColor; border-radius: 14px; background: var(--surface-soft); font-size: 1.55rem; font-weight: 800; }
.is-processing .status-marker { color: #87560d; }
.is-completed .status-marker { color: #176d58; }
.is-failed .status-marker { color: #a73047; }
:global(.dark) .is-processing .status-marker { color: #f6c56b; }
:global(.dark) .is-completed .status-marker { color: #82e5ba; }
:global(.dark) .is-failed .status-marker { color: #ffa1ab; }
.status-history { display: grid; gap: 8px; margin: 14px 0 0; padding-inline-start: 20px; }
.status-history time { display: inline-block; margin-inline-start: 8px; color: var(--muted); }
.order-status-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 14px; }
.status-action { border-color: var(--primary); color: white; background: var(--primary); }

.v49-heading { display:flex; align-items:center; gap:12px; min-height:78px; margin:10px 0; padding:14px 16px; border:1px solid var(--border); border-radius:9px; background:var(--surface-soft); }
.v49-heading-icon { display:grid; place-items:center; width:34px; height:34px; border:1px solid var(--border); border-radius:8px; color:var(--primary-text); background:var(--surface); flex:none; }
.v49-heading-icon svg { width:20px; height:20px; }
.v49-heading .page-title { margin:0; font-size:clamp(20px,2vw,27px); line-height:1.25; }
.v49-heading p { margin:3px 0 0; font-size:13px; color:var(--muted); }
.status-card { margin:16px auto; padding:24px; min-height:230px; display:flex; flex-direction:column; justify-content:center; }
.status-summary h2 { font-size:22px; }
.status-marker { border-radius:12px; }
.page-wrap { width:min(1296px, 100%); margin-inline:auto; }
.status-card { max-width:720px; gap:12px; text-align:center; }
.status-marker svg { width:26px; height:26px; }
.neutral-marker { color:var(--primary-text); }
.status-loading { display:grid; place-items:center; color:var(--muted); }
.status-error:focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.order-status-actions { margin-top:0; }
.v49-heading .page-title { font-weight:700; }
.status-card { min-height: min(330px, 70vh); }
.status-card .status-marker { width:76px; min-height:76px; border-radius:17px; }
.status-marker svg { width:35px; height:35px; }
.status-summary h2 { font-size:clamp(20px, 2vw, 26px); font-weight:700; }
</style>
