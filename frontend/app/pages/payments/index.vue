<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
const formatMinorUnits = useCurrencyPrecision()

type Payment = {
  id: string
  status: string
  amount_minor: string
  currency_code: string
  created_at: string
  relatedPaymentMethodId?: { name?: string }
  relatedPaymentIntentId?: { purpose?: string }
}
type Page = { data: Payment[]; total: number }

const route = useRoute()
const { $api } = useNuxtApp()
const page = ref(1)
const pageSize = 25
const ready = ref(false)
const heading = ref<HTMLHeadingElement>()
const alert = ref<HTMLDivElement>()
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData<Page>(
  () => `payments:${page.value}`,
  () => $api.listMyFinancePayments<Page>(`page=${page.value}&pageSize=${pageSize}`).catch(asNuxtApiError),
)
const needsSignIn = computed(() => error.value?.statusCode === 401)
const hasNext = computed(() => page.value * pageSize < (data.value?.total ?? 0))

watch(status, (state) => {
  if (ready.value && state === 'error' && document.activeElement === heading.value) alert.value?.focus()
}, { flush: 'post' })

function changePage(next: number) {
  heading.value?.focus()
  page.value = next
}

function retry() {
  heading.value?.focus()
  return refresh()
}
</script>

<template>
  <section class="page-wrap" :aria-busy="status === 'pending'">
    <p class="breadcrumb"><NuxtLink to="/wallet">Wallet</NuxtLink> / ประวัติการชำระเงิน</p>
    <h1 ref="heading" class="page-title" tabindex="-1">ประวัติการชำระเงิน</h1>
    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดรายการ…</div>
    <div v-else-if="error" ref="alert" class="state-panel error-panel" role="alert" tabindex="-1">
      <template v-if="needsSignIn">
        เข้าสู่ระบบเพื่อดูการชำระเงิน
        <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else>
        โหลดประวัติไม่สำเร็จ
        <button class="button-secondary" type="button" :disabled="!ready" @click="retry">ลองอีกครั้ง</button>
      </template>
    </div>
    <div v-else-if="!data?.data.length" class="state-panel empty-state">ยังไม่มีรายการชำระเงินจริง</div>
    <div v-else class="payment-list">
      <article v-for="item in data.data" :key="item.id">
        <div>
          <strong>{{ item.relatedPaymentIntentId?.purpose ?? 'การชำระเงิน' }}</strong>
          <p>{{ item.relatedPaymentMethodId?.name ?? 'ช่องทางไม่ระบุ' }} · {{ new Date(item.created_at).toLocaleString('th-TH') }}</p>
        </div>
        <div><strong>{{ formatMinorUnits(item.amount_minor, item.currency_code) }}</strong><p>{{ item.status }}</p></div>
        <NuxtLink :to="`/payments/${item.id}`">รายละเอียด</NuxtLink>
      </article>
    </div>
    <nav v-if="data?.total || page > 1" class="pager" aria-label="หน้าประวัติการชำระเงิน">
      <button class="button-secondary" type="button" :disabled="!ready || page <= 1 || status === 'pending'" @click="changePage(page - 1)">ก่อนหน้า</button>
      <span aria-live="polite">หน้า {{ page }}</span>
      <button class="button-secondary" type="button" :disabled="!ready || !hasNext || status !== 'success'" @click="changePage(page + 1)">ถัดไป</button>
    </nav>
  </section>
</template>
<style scoped>
.payment-list{display:grid;gap:8px}
.payment-list article{display:flex;align-items:center;gap:14px;padding:14px;border:1px solid var(--border);border-radius:9px;background:var(--surface)}
.payment-list article>div:first-child {
  flex: 1;
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.payment-list p{margin:4px 0;color:var(--muted)}
.pager{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:16px}
@media(max-width:650px){.payment-list article{align-items:flex-start;flex-direction:column}}
</style>
