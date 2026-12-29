<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
const formatMinorUnits = useCurrencyPrecision()

type Receipt = {
  id: string
  receipt_number?: string
  order_id?: string
  amount_minor?: string
  currency_code?: string
  issued_at?: string
}
type Result = { data?: Receipt[]; total?: number } | Receipt[]

const route = useRoute()
const { $api } = useNuxtApp()
const config = useRuntimeConfig()
const apiBase = String(config.public.apiBaseUrl || 'http://127.0.0.1:8000').replace(/\/$/u, '')
const ready = ref(false)
const page = ref(1)
const pageSize = 50
const heading = ref<HTMLHeadingElement>()
const alert = ref<HTMLDivElement>()
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData<Result>(
  () => `my-receipts:${page.value}`,
  () => $api.listMyReceipts<Result>(`page=${page.value}&pageSize=${pageSize}`).catch(asNuxtApiError),
)
const rows = computed(() => Array.isArray(data.value) ? data.value : data.value?.data ?? [])
const total = computed(() => Array.isArray(data.value) ? data.value.length : data.value?.total ?? rows.value.length)
const needsSignIn = computed(() => error.value?.statusCode === 401)
const money = (receipt: Receipt) => formatMinorUnits(receipt.amount_minor ?? '0', receipt.currency_code ?? 'THB')

watch(status, (state) => {
  if (ready.value && state === 'error' && document.activeElement === heading.value) alert.value?.focus()
}, { flush: 'post' })

function retry() {
  heading.value?.focus()
  return refresh()
}

function changePage(next: number) {
  heading.value?.focus()
  page.value = next
}
</script>

<template>
  <section class="page-wrap" :aria-busy="status === 'pending'">
    <p class="breadcrumb"><NuxtLink to="/orders">คำสั่งซื้อ</NuxtLink> / ใบเสร็จ</p>
    <h1 ref="heading" class="page-title" tabindex="-1">ใบเสร็จของฉัน</h1>
    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดใบเสร็จ…</div>
    <div v-else-if="error" ref="alert" class="state-panel error-panel" role="alert" tabindex="-1">
      <template v-if="needsSignIn">
        เข้าสู่ระบบเพื่อดูใบเสร็จ
        <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else>
        โหลดใบเสร็จไม่สำเร็จ
        <button class="button-secondary" type="button" :disabled="!ready" @click="retry">ลองอีกครั้ง</button>
      </template>
    </div>
    <div v-else-if="!rows.length" class="state-panel empty-state">ยังไม่มีใบเสร็จ</div>
    <div v-else class="receipt-list">
      <article v-for="receipt in rows" :key="receipt.id">
        <div>
          <strong>{{ receipt.receipt_number ?? receipt.id }}</strong>
          <p>คำสั่งซื้อ {{ receipt.order_id }} · {{ receipt.issued_at ? new Date(receipt.issued_at).toLocaleDateString('th-TH') : '—' }}</p>
        </div>
        <strong>{{ money(receipt) }}</strong>
        <a
          :href="`${apiBase}/v1/commerce/receipts/me/${encodeURIComponent(receipt.id)}/download`"
          :aria-label="`เปิด / ดาวน์โหลดใบเสร็จ ${receipt.receipt_number ?? receipt.id} ในแท็บใหม่`"
          target="_blank" rel="noopener"
        >เปิด / ดาวน์โหลด</a>
      </article>
    </div>
    <nav v-if="!needsSignIn && (total > pageSize || page > 1)" class="receipt-pagination" aria-label="หน้าใบเสร็จ">
      <button class="button-secondary" type="button" :disabled="!ready || page <= 1 || status === 'pending'" @click="changePage(page - 1)">ก่อนหน้า</button>
      <span aria-live="polite">หน้า {{ page }}</span>
      <button class="button-secondary" type="button" :disabled="!ready || status !== 'success' || page * pageSize >= total" @click="changePage(page + 1)">ถัดไป</button>
    </nav>
  </section>
</template>
<style scoped>
.receipt-list{display:grid;gap:10px}
.receipt-list article{display:flex;align-items:center;gap:14px;padding:16px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}
.receipt-list article>div{flex:1;min-width:0;overflow-wrap:anywhere}
.receipt-list p{margin:5px 0;color:var(--muted)}
.receipt-pagination{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;margin-top:16px}
@media(max-width:650px){.receipt-list article{align-items:flex-start;flex-direction:column}}
</style>
