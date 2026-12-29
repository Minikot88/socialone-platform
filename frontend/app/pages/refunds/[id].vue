<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
const formatMinorUnits = useCurrencyPrecision()
type Refund = { id: string; order_id: string | null; amount_minor: string; currency_code: string; status: string; reason: string; created_at: string; completed_at: string | null }

const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const heading = ref<HTMLHeadingElement>()
const errorPanel = ref<HTMLDivElement>()
const retryButton = ref<HTMLButtonElement>()
const { data, status, error, refresh } = await useAsyncData(
  () => 'refund:' + id.value,
  async () => {
    try { return await $api.getMyFinanceRefund<Refund>(id.value) }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)

async function retryRefund() {
  const refundId = id.value
  await refresh()
  await nextTick()
  if (refundId !== id.value) return
  if (error.value) (retryButton.value ?? errorPanel.value)?.focus()
  else heading.value?.focus()
}
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/refunds">ประวัติการคืนเงิน</NuxtLink> / รายละเอียด</p>
    <h1 ref="heading" class="page-title" tabindex="-1">รายละเอียดคำขอคืนเงิน</h1>
    <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดรายละเอียด…</p>
    <div v-else-if="error" ref="errorPanel" class="state-panel error-panel" role="alert" tabindex="-1">
      <template v-if="error.statusCode === 401">
        เข้าสู่ระบบเพื่อดูคำขอคืนเงิน <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else-if="error.statusCode === 404">ไม่พบคำขอคืนเงิน</template>
      <template v-else>
        โหลดรายละเอียดไม่สำเร็จ <button ref="retryButton" type="button" class="button-secondary" @click="retryRefund">ลองอีกครั้ง</button>
      </template>
    </div>
    <article v-else-if="data" class="refund-detail">
      <dl>
        <dt>จำนวน</dt><dd>{{ formatMinorUnits(data.amount_minor, data.currency_code) }}</dd>
        <dt>สถานะ</dt><dd>{{ data.status }}</dd>
        <dt>เหตุผล</dt><dd>{{ data.reason }}</dd>
        <dt>ส่งคำขอ</dt><dd><time :datetime="data.created_at">{{ new Date(data.created_at).toLocaleString('th-TH') }}</time></dd>
        <dt>ดำเนินการแล้ว</dt>
        <dd>
          <time v-if="data.completed_at" :datetime="data.completed_at">{{ new Date(data.completed_at).toLocaleString('th-TH') }}</time>
          <template v-else>ยังไม่เสร็จ</template>
        </dd>
      </dl>
      <NuxtLink v-if="data.order_id" :to="`/orders/status/${data.order_id}`">ติดตามคำสั่งซื้อที่เกี่ยวข้อง</NuxtLink>
    </article>
  </section>
</template>

<style scoped>
.refund-detail { max-width: 650px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
dl { display: grid; grid-template-columns: minmax(90px, 35%) minmax(0, 1fr); gap: 9px; }
dd { margin: 0; overflow-wrap: anywhere; }
</style>
