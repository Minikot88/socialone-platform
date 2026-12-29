<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
const formatMinorUnits = useCurrencyPrecision()

type Payment = {
  status: string
  amount_minor: string
  currency_code: string
  created_at: string
  relatedPaymentMethodId?: { name?: string }
  relatedPaymentIntentId?: { purpose?: string }
}

const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const ready = ref(false)
const content = ref<HTMLElement>()
const heading = ref<HTMLHeadingElement>()
const alert = ref<HTMLDivElement>()
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData<Payment>(
  () => `payment:${id.value}`,
  () => $api.getMyFinancePayment<Payment>(id.value).catch(asNuxtApiError),
)
const errorStatus = computed(() => error.value?.statusCode)

watch(status, (state) => {
  if (!ready.value || document.activeElement !== content.value) return
  if (state === 'success') heading.value?.focus()
  if (state === 'error') alert.value?.focus()
}, { flush: 'post' })

function retry() {
  content.value?.focus()
  return refresh()
}
</script>

<template>
  <section ref="content" class="page-wrap" tabindex="-1" :aria-busy="status === 'pending'">
    <p class="breadcrumb"><NuxtLink to="/payments">ประวัติการชำระเงิน</NuxtLink> / รายละเอียด</p>
    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดรายละเอียด…</div>
    <div v-else-if="error" ref="alert" class="state-panel error-panel" role="alert" tabindex="-1">
      <template v-if="errorStatus === 401">
        เข้าสู่ระบบเพื่อดูรายการ
        <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else-if="errorStatus === 403 || errorStatus === 404">ไม่พบรายการชำระเงินสำหรับบัญชีนี้</template>
      <template v-else>
        โหลดรายละเอียดการชำระเงินไม่สำเร็จ
        <button class="button-secondary" type="button" :disabled="!ready" @click="retry">ลองอีกครั้ง</button>
      </template>
    </div>
    <article v-else-if="data" class="payment-detail">
      <h1 ref="heading" class="page-title" tabindex="-1">รายละเอียดการชำระเงิน</h1>
      <dl>
        <dt>วัตถุประสงค์</dt><dd>{{ data.relatedPaymentIntentId?.purpose }}</dd>
        <dt>สถานะ</dt><dd>{{ data.status }}</dd>
        <dt>ยอด</dt><dd>{{ formatMinorUnits(data.amount_minor, data.currency_code) }}</dd>
        <dt>ช่องทาง</dt><dd>{{ data.relatedPaymentMethodId?.name ?? '—' }}</dd>
        <dt>เวลาสร้าง</dt><dd>{{ new Date(data.created_at).toLocaleString('th-TH') }}</dd>
      </dl>
      <p class="disabled-note">หน้านี้เป็นประวัติเท่านั้น ไม่มีการเรียกเก็บเงิน</p>
    </article>
  </section>
</template>
<style scoped>
.payment-detail{max-width:650px;padding:18px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}
dl {
  display: grid;
  grid-template-columns: min(35%, 140px) minmax(0, 1fr);
  gap: 9px;
}
dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
