<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { formatMinorUnits } from "~/utils/money";
const route = useRoute();
const { $api } = useNuxtApp();
const id = computed(() => String(route.params.id));
type Variant = {
  id: string;
  name: string;
  fromCatalogPricesVariantId?: Array<{
    currency_code: string;
    retail_minor: string;
  }>;
};
type Product = {
  id: string;
  name: string;
  description?: string;
  fromCatalogProductVariantsProductId?: Variant[];
};
type Availability = {
  available: boolean;
  catalog_available?: boolean;
  fulfillment_ready?: boolean;
  variant_count?: number;
};
const { data, status, error, refresh } = await useAsyncData<Product>(
  `membership:${id.value}`,
  () =>
    $api.getJson<Product>(
      `v1/digital/memberships/${encodeURIComponent(id.value)}`,
    ),
  { watch: [id] },
);
const { data: availability } = await useAsyncData<Availability>(
  `membership-availability:${id.value}`,
  () =>
    $api.getJson<Availability>(
      `v1/digital/memberships/${encodeURIComponent(id.value)}/availability`,
    ),
  { watch: [id] },
);
const money = (p: { currency_code: string; retail_minor: string }) =>
  formatMinorUnits(p.retail_minor, p.currency_code);
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/digital/memberships">สมาชิกดิจิทัล</NuxtLink> / รายละเอียดแพ็กเกจ
    </p>
    <h1 v-if="status === 'pending' || error" class="page-title">รายละเอียดแพ็กเกจสมาชิก</h1>
    <div v-if="status === 'pending'" class="state-panel">
      กำลังโหลดรายละเอียด…
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError
          ? "ไม่พบแพ็กเกจที่เปิดเผย"
          : "โหลดแพ็กเกจไม่สำเร็จ"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <article v-else-if="data" class="membership-detail">
      <span class="eyebrow">แพ็กเกจสมาชิก</span>
      <h1 class="page-title">{{ data.name }}</h1>
      <p class="page-intro">{{ data.description }}</p>
      <h2>ระยะเวลาและราคา</h2>
      <div
        v-if="data.fromCatalogProductVariantsProductId?.length"
        class="variant-list"
      >
        <div v-for="v in data.fromCatalogProductVariantsProductId" :key="v.id">
          <strong>{{ v.name }}</strong
          ><span v-if="v.fromCatalogPricesVariantId?.[0]">{{
            money(v.fromCatalogPricesVariantId[0])
          }}</span
          ><span v-else>ยังไม่มีราคาที่เผยแพร่</span>
        </div>
      </div>
      <p v-else class="disabled-note">ยังไม่มีแพ็กเกจย่อยพร้อมแสดง</p>
      <div class="state-panel">
        {{
          availability?.available
            ? "พร้อมให้บริการ"
            : "ระบบยังไม่ยืนยันความพร้อมในการส่งมอบ"
        }}
      </div>
      <button class="form-submit" disabled>สั่งซื้อยังไม่พร้อมใช้งาน</button>
    </article>
  </section>
</template>
<style scoped>
.membership-detail {
  max-width: 760px;
  margin-top: 18px;
  padding: 20px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}
.variant-list {
  display: grid;
  gap: 8px;
}
.variant-list > div {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 0;
  border-bottom: 1px solid var(--border);
}
.membership-detail .form-submit {
  margin-top: 14px;
}
</style>
