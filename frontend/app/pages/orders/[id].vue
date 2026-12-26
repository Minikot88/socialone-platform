<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { formatMinorUnits } from "~/utils/money";
const route = useRoute();
const { $api } = useNuxtApp();
const id = computed(() => String(route.params.id));
type Order = {
  id: string;
  order_number?: string;
  status?: string;
  currency_code?: string;
  total_minor?: string;
  created_at?: string;
  items?: Array<Record<string, unknown>>;
};
const { data, status, error, refresh } = await useAsyncData<Order>(
  `order:${id.value}`,
  () => $api.getMyOrder<Order>(id.value),
  { watch: [id] },
);
const money = (raw?: string) =>
  formatMinorUnits(raw ?? "0", data.value?.currency_code ?? "THB");
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/orders">ประวัติคำสั่งซื้อ</NuxtLink> / รายละเอียด
    </p>
    <h1 v-if="status === 'pending' || error" class="page-title">รายละเอียดคำสั่งซื้อ</h1>
    <div v-if="status === 'pending'" class="state-panel">
      กำลังโหลดรายละเอียด…
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError && error.status === 401
          ? "เข้าสู่ระบบเพื่อดูคำสั่งซื้อนี้"
          : "ไม่พบรายละเอียดคำสั่งซื้อ"
      }}
      <NuxtLink
        v-if="error instanceof ApiRequestError && error.status === 401"
        to="/auth/login"
        >เข้าสู่ระบบ</NuxtLink
      ><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="data"
      ><h1 class="page-title">คำสั่งซื้อ {{ data.order_number ?? data.id }}</h1>
      <section class="order-card">
        <p>
          สถานะ: <strong>{{ data.status }}</strong>
        </p>
        <p>
          วันที่:
          {{
            data.created_at
              ? new Date(data.created_at).toLocaleString("th-TH")
              : "—"
          }}
        </p>
        <p>
          ยอดรวม: <strong>{{ money(data.total_minor) }}</strong>
        </p>
        <NuxtLink to="/receipts">ดูใบเสร็จ</NuxtLink>
      </section>
      <h2>รายการสินค้า</h2>
      <ul class="order-items">
        <li v-for="(item, i) in data.items ?? []" :key="String(item.id ?? i)">
          {{ String(item.product_name ?? item.name ?? "สินค้า") }}
          <span>{{ String(item.status ?? "") }}</span>
        </li>
      </ul></template
    >
  </section>
</template>
<style scoped>
.order-card,
.order-items li {
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
}
.order-card {
  max-width: 680px;
}
.order-items {
  list-style: none;
  padding: 0;
  display: grid;
  gap: 8px;
}
.order-items li {
  display: flex;
  justify-content: space-between;
}
</style>
