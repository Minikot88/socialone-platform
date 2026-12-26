<script setup lang="ts">
import { ApiRequestError } from "@socialone/api-client";
import { formatMinorUnits } from "~/utils/money";
const route = useRoute();
const { $api } = useNuxtApp();
const id = computed(() => String(route.params.id));
const nestedOffers = computed(() => route.path.endsWith("/offers"));
type Price = { variant?: string; currency_code: string; retail_minor: string };
type Offer = {
  id: string;
  relatedProgramId?: { name?: string; network?: string };
};
type Gear = {
  id: string;
  name: string;
  description?: string;
  fromMarketplaceGearDetailsProductId?: {
    warranty_months?: number;
    relatedManufacturerBrandId?: { name?: string };
    specifications?: Record<string, unknown>;
  };
  prices: Price[];
  affiliate_offers?: Offer[];
};
const { data, status, error, refresh } = await useAsyncData<Gear>(
  `gear:${id.value}`,
  () =>
    $api.getJson<Gear>(`v1/marketplace/gear/${encodeURIComponent(id.value)}`),
  { watch: [id] },
);
const { data: offers } = await useAsyncData<Offer[]>(
  `gear-offers:${id.value}`,
  () =>
    $api.getJson<Offer[]>(
      `v1/marketplace/gear/${encodeURIComponent(id.value)}/offers`,
    ),
  { watch: [id] },
);
const money = (price: Price) =>
  formatMinorUnits(price.retail_minor, price.currency_code);
</script>
<template>
  <NuxtPage v-if="nestedOffers" />
  <section v-else class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/marketplace/gear">อุปกรณ์เกมมิ่ง</NuxtLink> / รายละเอียดสินค้า
    </p>
    <h1 v-if="status === 'pending' || error" class="page-title">รายละเอียดอุปกรณ์เกมมิ่ง</h1>
    <div v-if="status === 'pending'" class="state-panel">กำลังโหลดสินค้า…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      {{
        error instanceof ApiRequestError ? "ไม่พบสินค้าที่เปิดเผย" : "โหลดสินค้าไม่สำเร็จ"
      }}
      <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <article v-else-if="data" class="gear-detail">
      <span class="eyebrow">{{
        data.fromMarketplaceGearDetailsProductId?.relatedManufacturerBrandId
          ?.name ?? "อุปกรณ์เกมมิ่ง"
      }}</span>
      <h1 class="page-title">{{ data.name }}</h1>
      <p class="page-intro">{{ data.description }}</p>
      <p v-if="data.fromMarketplaceGearDetailsProductId?.warranty_months">
        รับประกัน
        {{ data.fromMarketplaceGearDetailsProductId.warranty_months }} เดือน
      </p>
      <h2>ราคาเผยแพร่</h2>
      <div v-if="data.prices.length" class="prices">
        <p v-for="(p, i) in data.prices" :key="`${p.currency_code}-${i}`">
          {{ p.variant }} <strong>{{ money(p) }}</strong>
        </p>
      </div>
      <div v-else class="disabled-note">ยังไม่มีราคาที่เผยแพร่</div>
      <h2>ข้อเสนอจากร้านค้า</h2>
      <ul v-if="offers?.length">
        <li v-for="offer in offers" :key="offer.id">
          {{
            offer.relatedProgramId?.name ??
            offer.relatedProgramId?.network ??
            "ร้านค้าพันธมิตร"
          }}
          <span>การซื้อจะดำเนินการบนเว็บไซต์ร้านค้า</span>
        </li>
      </ul>
      <p v-else class="disabled-note">ไม่มีข้อเสนอจากพันธมิตรที่ใช้งานอยู่</p>
    </article>
  </section>
</template>
<style scoped>
.gear-detail {
  max-width: 760px;
  margin-top: 20px;
  padding: 20px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}
.prices p {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid var(--border);
}
.gear-detail li {
  margin: 10px 0;
}
.gear-detail li span {
  display: block;
  color: var(--muted);
  font-size: 12px;
}
</style>
