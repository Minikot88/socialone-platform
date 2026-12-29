<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import MarketActivityLink from "~/components/MarketActivityLink.vue"
import { asNuxtApiError } from "~/utils/nuxt-api-error";
const formatMinorUnits = useCurrencyPrecision()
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
  fromCatalogProductCategoriesProductId?: Array<{ relatedCategoryId?: { id: string; name: string } }>;
  fromMarketplaceGearDetailsProductId?: {
    warranty_months?: number;
    relatedManufacturerBrandId?: { name?: string };
    specifications?: Record<string, unknown>;
  };
  prices: Price[];
  affiliate_offers?: Offer[];
};
const ready = ref(false);
const heading = ref<HTMLHeadingElement>();
const productRetry = ref<HTMLButtonElement>();
const offersHeading = ref<HTMLHeadingElement>();
const offerRetry = ref<HTMLButtonElement>();
onMounted(() => { ready.value = true; });
const { data, status, error, refresh } = await useAsyncData<Gear>(
  () => `gear:${id.value}`,
  async () => {
    try { return await $api.getJson<Gear>(`v1/marketplace/gear/${encodeURIComponent(id.value)}`); }
    catch (cause) { return asNuxtApiError(cause); }
  },
);
const { data: offers, status: offerStatus, error: offerError, refresh: refreshOffers } = await useAsyncData<Offer[]>(
  () => `gear-offers:${id.value}`,
  () =>
    $api.getJson<Offer[]>(
      `v1/marketplace/gear/${encodeURIComponent(id.value)}/offers`,
    ),
);
const specLabels: Record<string, string> = { type: "ประเภท", connection: "การเชื่อมต่อ", wireless: "ไร้สาย", switch_type: "ชนิดสวิตช์", material: "วัสดุ" };
const specifications = computed(() => Object.entries(data.value?.fromMarketplaceGearDetailsProductId?.specifications ?? {})
  .filter(([key, value]) => key !== "featured" && (typeof value === "string" || typeof value === "number" || typeof value === "boolean"))
  .map(([key, value]) => ({
    key,
    label: Object.hasOwn(specLabels, key) ? specLabels[key] : key.replaceAll("_", " "),
    text: typeof value === "boolean" ? value ? "ใช่" : "ไม่ใช่" : String(value),
  })));
const categories = computed(() => data.value?.fromCatalogProductCategoriesProductId?.flatMap(link =>
  link.relatedCategoryId ? [link.relatedCategoryId.name] : [],
) ?? []);
const warranty = computed(() => data.value?.fromMarketplaceGearDetailsProductId?.warranty_months);
const money = (price: Price) =>
  formatMinorUnits(price.retail_minor, price.currency_code);
async function retryProduct() {
  heading.value?.focus();
  await refresh();
  await nextTick();
  if (document.activeElement === heading.value && error.value) productRetry.value?.focus();
}
async function retryOffers() {
  offersHeading.value?.focus();
  await refreshOffers();
  await nextTick();
  if (document.activeElement === offersHeading.value && offerError.value) offerRetry.value?.focus();
}
const gearPositions: Record<string,string> = { 'คีย์บอร์ด mechanical':'0% 12.5%', 'เมาส์ไร้สาย':'50% 12.5%', 'หูฟัง gaming':'100% 12.5%', 'จอ gaming':'0% 87.5%', 'game controller':'50% 87.5%', 'mouse pad':'100% 87.5%' };
function gearPosition(name:string) { return gearPositions[name.trim().toLowerCase()]; }
</script>
<template>
  <NuxtPage v-if="nestedOffers" />
  <section v-else class="page-wrap">
    <p class="breadcrumb">
      <NuxtLink to="/">SocialOne</NuxtLink> / <NuxtLink to="/marketplace/gear">อุปกรณ์เกมมิ่ง</NuxtLink> / รายละเอียดสินค้า
    </p>
    <header class="gear-heading"><span class="heading-icon" aria-hidden="true"><StoreIcon name="monitor" /></span><div><h1 ref="heading" class="page-title" tabindex="-1">รายละเอียดสินค้า</h1><p>Product Detail</p></div></header>
    <MarketActivityLink code="GAMING_GEAR" />
    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดสินค้า…</div>
    <div v-else-if="error?.statusCode === 404" class="gear-detail">
      <section class="gear-panel">
        <div class="gear-picture empty-picture"><StoreIcon name="monitor" /><span>ไม่มีภาพสินค้า</span></div>
        <h2>รายละเอียดสินค้า</h2>
        <p class="missing-product-note" role="status">ไม่พบสินค้าที่เปิดเผย</p>
        <dl class="gear-specs missing-specs">
          <dt>หมวดหมู่</dt><dd>—</dd>
          <dt>สินค้า</dt><dd>—</dd>
          <dt>รายละเอียด</dt><dd>—</dd>
        </dl>
      </section>
      <aside class="gear-panel gear-offers">
        <h2 class="offer-heading"><StoreIcon name="orders" /> ข้อเสนอสินค้า</h2>
        <div class="offer-price missing-price"><span>ยังไม่มีราคาที่เผยแพร่</span><strong>—</strong></div>
        <dl class="missing-offer-specs">
          <div><dt>รูปแบบ</dt><dd>—</dd></div>
          <div><dt>ลิงก์ร้านค้า</dt><dd>—</dd></div>
        </dl>
        <div class="offer-actions">
          <button class="button-primary" type="button" disabled>ดูข้อเสนอจากร้านค้า</button>
          <button class="button-secondary" type="button" disabled>เปรียบเทียบสินค้า</button>
          <NuxtLink class="button-secondary" to="/marketplace/gear">กลับไปเลือกสินค้า</NuxtLink>
        </div>
      </aside>
    </div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      โหลดสินค้าไม่สำเร็จ
      <button ref="productRetry" type="button" class="button-secondary" :disabled="!ready" @click="retryProduct">ลองอีกครั้ง</button>
    </div>
    <div v-else-if="data" class="gear-detail">
      <article class="gear-panel">
        <div class="gear-picture" :class="{ illustrated: gearPosition(data.name) }" :style="gearPosition(data.name) ? { backgroundPosition: gearPosition(data.name) } : undefined" aria-hidden="true"><span v-if="!gearPosition(data.name)">{{ data.name }}</span></div>
        <h2>รายละเอียดสินค้า</h2>
        <dl class="gear-specs">
          <template v-if="categories.length">
            <dt>หมวดหมู่</dt><dd>{{ categories.join(' · ') }}</dd>
          </template>
          <template v-if="data.fromMarketplaceGearDetailsProductId?.relatedManufacturerBrandId?.name">
            <dt>ผู้ผลิต</dt><dd>{{ data.fromMarketplaceGearDetailsProductId.relatedManufacturerBrandId.name }}</dd>
          </template>
          <template v-if="warranty !== undefined && warranty !== null">
            <dt>การรับประกัน</dt><dd>{{ warranty === 0 ? 'ไม่มีการรับประกัน' : `${warranty} เดือน` }}</dd>
          </template>
        </dl>
        <p v-if="data.description" class="page-intro">{{ data.description }}</p>
        <h3>ข้อมูลสเปกที่เผยแพร่</h3>
        <dl v-if="specifications.length" class="gear-specs">
          <template v-for="item in specifications" :key="item.key">
            <dt>{{ item.label }}</dt><dd>{{ item.text }}</dd>
          </template>
        </dl>
        <p v-else class="disabled-note">ยังไม่มีข้อมูลสเปกที่เผยแพร่</p>
      </article>
      <aside class="gear-panel gear-offers">
      <h2 class="offer-heading"><StoreIcon name="orders" /> ข้อเสนอสินค้า</h2>
      <div class="offer-price"><h3>{{ data.name }}</h3><span>ราคาที่เผยแพร่</span>
      <div v-if="data.prices?.length" class="prices">
        <p v-for="(p, i) in data.prices" :key="`${p.currency_code}-${i}`">
          {{ p.variant }} <strong>{{ money(p) }}</strong>
        </p>
      </div>
      <div v-else class="disabled-note">ยังไม่มีราคาที่เผยแพร่</div>
      </div>
      <div class="offer-actions"><NuxtLink class="button-primary" :to="{ path: '/marketplace/gear/' + id + '/offers' }">ดูข้อเสนอจากร้านค้า</NuxtLink>
      <NuxtLink class="button-secondary" :to="{ path: '/marketplace/gear/compare', query: { ids: id } }">เปรียบเทียบสินค้า</NuxtLink></div>
      <h2 ref="offersHeading" tabindex="-1">ข้อเสนอจากร้านค้า</h2>
      <p v-if="offerStatus === 'pending'" role="status">กำลังโหลดข้อเสนอ…</p>
      <div v-else-if="offerError" class="state-panel error-panel" role="alert">
        โหลดข้อเสนอไม่สำเร็จ
        <button ref="offerRetry" type="button" class="button-secondary" :disabled="!ready" @click="retryOffers">ลองโหลดข้อเสนออีกครั้ง</button>
      </div>
      <ul v-else-if="offers?.length">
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
      </aside>
    </div>
  </section>
</template>
<style scoped>
.gear-heading { max-width:1160px; margin:12px auto; padding:14px 16px; border:1px solid var(--border); border-radius:10px; background:var(--surface-soft); overflow-wrap:anywhere; }
.gear-heading .page-title { margin:0; }
.gear-detail {
  display:grid;
  grid-template-columns:minmax(0,3fr) minmax(0,2fr);
  gap:14px;
  max-width: 1160px;
  margin:14px auto;
}
.gear-panel {
  min-width:0;
  padding:16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  overflow-wrap:anywhere;
}
.gear-panel h2 { margin:0 0 12px; font-size:18px; font-weight:700; }
.gear-panel h3 { margin:14px 0 8px; font-size:16px; font-weight:650; }
.gear-specs { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,3fr); gap:6px 10px; margin:0; }
.gear-specs dt { color:var(--muted); }
.gear-specs dd { margin:0; }
.gear-offers { align-self:start; }
.prices p {
  display: flex;
  justify-content: space-between;
  flex-wrap:wrap;
  gap:8px;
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
@media(max-width:720px) { .gear-detail { grid-template-columns:minmax(0,1fr); } }

.gear-picture { display:grid; place-items:center; aspect-ratio:3 / 2; width:100%; overflow:hidden; background:#10263f url('/v49/signature-background.webp') center / cover; color:white; text-align:center; }
.gear-picture.illustrated { background-image:url('/v49/gear-atlas.png'); background-size:300% auto; background-repeat:no-repeat; }
.gear-picture span { font:700 22px 'SocialOne Hand',cursive; padding:12px; overflow-wrap:anywhere; }
.gear-panel .gear-picture { margin:-16px -16px 14px; width:calc(100% + 32px); border-radius:11px 11px 0 0; }
.gear-offers { background:var(--surface-soft); }
.gear-heading { display:flex; align-items:center; gap:12px; min-height:78px; }
.heading-icon { display:grid; place-items:center; width:34px; height:34px; border:1px solid var(--border); border-radius:8px; background:var(--surface); color:var(--primary-text); }
.gear-heading p { margin:3px 0 0; color:var(--muted); font-size:13px; }
.gear-heading { max-width:1160px; margin:10px auto; }
.gear-panel .gear-picture { aspect-ratio:1.9 / 1; margin-bottom:0; }
.gear-panel:not(.gear-offers) h2 { margin:0 -16px 12px; padding:14px 16px; border-bottom:1px solid var(--border); }
.gear-offers { background:var(--surface); padding:0; overflow:hidden; }
.gear-offers > :not(.offer-heading):not(.offer-price):not(.offer-actions) { margin:12px 16px; }
.offer-heading { display:flex; gap:8px; align-items:center; padding:14px 16px; margin:0 !important; border-bottom:1px solid var(--border); }
.offer-price { padding:16px; background:var(--surface-soft); color:var(--primary-text); }
.offer-price h3 { margin:0 0 3px; color:var(--text); font-size:20px; }
.offer-price .prices p { display:flex; flex-direction:column; padding:0; border:0; margin:4px 0 0; }
.offer-price .prices strong { font-size:28px; }
.offer-actions { display:grid; gap:8px; margin:14px 16px; }
.offer-actions a { text-align:center; }
.offer-actions .button-primary { background:var(--primary); border-color:var(--primary); color:white; }
</style>

<style scoped>
.gear-heading { min-height:68px; padding:10px 14px; gap:12px; }
.heading-icon { flex:none; }
.heading-icon .store-icon { width:22px; height:22px; }
.empty-picture { margin:-16px -16px 14px; width:calc(100% + 32px); aspect-ratio:1.9 / 1; border-radius:11px 11px 0 0; align-content:center; gap:8px; font:600 14px system-ui,sans-serif; }
.empty-picture .store-icon { width:32px; height:32px; }
.gear-offers > .button-secondary { display:inline-flex; }
</style>

<style scoped>
.market-title-banner h1, .gear-heading .page-title { font-size:22px; line-height:1.3; font-weight:750; }
@media(max-width:700px) { .market-title-banner h1, .gear-heading .page-title { font-size:18px; } }
</style>

<style scoped>
.missing-product-note { margin:0 0 12px; color:var(--muted); font-size:14px; }
.missing-specs { gap:0; }
.missing-specs dt, .missing-specs dd { padding:10px 0; border-top:1px solid var(--border); }
.missing-specs dd { text-align:end; font-weight:700; }
.missing-price { display:grid; gap:3px; }
.missing-price span { color:var(--muted); font-size:14px; }
.missing-price strong { font-size:26px; color:var(--primary-text); }
.missing-offer-specs { margin:0 16px !important; }
.missing-offer-specs > div { display:flex; justify-content:space-between; gap:8px; padding:11px 0; border-bottom:1px solid var(--border); }
.missing-offer-specs dt { color:var(--muted); }
.missing-offer-specs dd { margin:0; font-weight:700; }
.offer-actions button:disabled { opacity:.55; cursor:not-allowed; }
.offer-actions a { display:flex; align-items:center; justify-content:center; }
@media(max-width:720px) { .gear-detail { gap:10px; } }
</style>
