<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { productArtwork, type ProductArtworkSource } from '~/utils/product-artwork'
import MarketActivityLink from '~/components/MarketActivityLink.vue'
import type { MembershipProduct, MembershipPrice } from '~/utils/membership'
const formatMinorUnits = useCurrencyPrecision()

const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const endpoint = computed(() => `v1/digital/memberships/${encodeURIComponent(id.value)}`)
const ready = ref(false)
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData(
  () => 'membership-detail:' + id.value,
  async () => {
    try { return await $api.getJson<MembershipProduct & ProductArtworkSource>(endpoint.value) }
    catch (cause) { return asNuxtApiError(cause) }
  },
)
const availability = await useAsyncData(
  () => 'membership-availability:' + id.value,
  () => data.value?.id === id.value
    ? $api.getJson<{ available: boolean }>(endpoint.value + '/availability')
    : Promise.resolve({ available: false }),
  { watch: [() => data.value?.id] },
)
const plans = computed(() => data.value?.fromCatalogProductVariantsProductId ?? [])
const selectedId = ref('')
watch([plans, () => route.query.plan], ([rows, requested]) => {
  const preferred = typeof requested === 'string' ? requested : ''
  if (rows.some(row => row.id === preferred)) selectedId.value = preferred
  else if (!rows.some(row => row.id === selectedId.value)) selectedId.value = rows[0]?.id ?? ''
}, { immediate: true })
const selected = computed(() => plans.value.find(row => row.id === selectedId.value))
const brand = computed(() => selected.value?.fromDigitalMembershipDetailsVariantId?.relatedMembershipBrandId?.name ?? data.value?.name ?? '')
const duration = computed(() => selected.value?.fromDigitalMembershipDetailsVariantId?.duration_days)
const priceText = (price?: MembershipPrice) => price ? formatMinorUnits(price.retail_minor, price.currency_code) : 'ยังไม่มีราคาที่เผยแพร่'
</script>

<template>
  <section class="page-wrap membership-page">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / <NuxtLink to="/digital/memberships">สมาชิกดิจิทัล</NuxtLink> / รายละเอียดแพ็กเกจสมาชิก</p>
    <header class="title-band"><span class="title-icon"><StoreIcon name="crown" /></span><div><h1>รายละเอียดแพ็กเกจสมาชิก</h1><p>Membership Detail</p></div></header>
    <p v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดรายละเอียด…</p>
    <div v-else-if="error && error.statusCode !== 404" class="state-panel error-panel" role="alert">
      โหลดแพ็กเกจไม่สำเร็จ <button type="button" class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <MarketActivityLink code="DIGITAL_SERVICES" />
    <div v-if="status !== 'pending' && (!error || error.statusCode === 404) && (data || error?.statusCode === 404)" class="detail-grid">
      <article class="detail-card">
        <header class="cover"><span class="brand-mark" aria-hidden="true"><img v-if="productArtwork(data)" :src="productArtwork(data)" alt=""><template v-else-if="brand">{{ brand.slice(0, 2).toUpperCase() }}</template><StoreIcon v-else name="crown" /></span><div><h2>{{ brand || 'แพ็กเกจสมาชิก' }}</h2><p v-if="selected">{{ selected.name }}</p><p v-else-if="!data">ไม่พบแพ็กเกจที่เผยแพร่</p></div></header>
        <h3 class="section-title"><StoreIcon name="crown" /> รายละเอียด</h3>
        <dl class="detail-rows"><div><dt>แพลตฟอร์ม</dt><dd>{{ brand || '—' }}</dd></div><div><dt>แพ็กเกจ</dt><dd>{{ selected?.name ?? data?.name ?? '—' }}</dd></div><div><dt>รายละเอียด</dt><dd>{{ data?.description || '—' }}</dd></div></dl>
      </article>
      <aside class="summary-card">
        <h2 class="section-title"><StoreIcon name="orders" /> สรุปคำสั่งซื้อ</h2>
        <div class="price-panel"><h3>{{ selected?.name ?? data?.name ?? 'ยังไม่มีแพ็กเกจ' }}</h3><p>ราคาแพ็กเกจที่เผยแพร่</p><strong>{{ data ? priceText(selected?.fromCatalogPricesVariantId?.[0]) : '—' }}</strong></div>
        <dl class="detail-rows"><div><dt>ระยะเวลา</dt><dd>{{ duration !== undefined ? duration + ' วัน' : '—' }}</dd></div></dl>
        <div class="summary-body">
          <label v-if="plans.length > 1" class="plan-select">เลือกแพ็กเกจ
            <select v-model="selectedId" :disabled="!ready"><option v-for="plan in plans" :key="plan.id" :value="plan.id">{{ plan.name }}</option></select>
          </label>
          <p v-else-if="!plans.length">ยังไม่มีแพ็กเกจย่อยที่เผยแพร่</p>
          <template v-if="data">
            <p v-if="availability.status.value === 'pending'" role="status">กำลังตรวจสถานะแพ็กเกจ…</p>
            <div v-else-if="availability.error.value" role="alert">ตรวจแพ็กเกจไม่สำเร็จ <button class="button-secondary" type="button" :disabled="!ready" @click="availability.refresh()">ลองอีกครั้ง</button></div>
            <p v-else class="availability" role="status">{{ availability.data.value?.available ? 'มีอย่างน้อยหนึ่งแพ็กเกจที่พร้อมให้บริการ ยังไม่ยืนยันแพ็กเกจที่เลือก' : 'ระบบยังไม่ยืนยันความพร้อมในการส่งมอบแพ็กเกจ' }}</p>
          </template>
          <p v-else role="status">ไม่พบแพ็กเกจที่เผยแพร่</p>
          <div class="actions"><button type="button" class="button-primary" disabled>ซื้อทันที</button><button type="button" class="button-secondary" disabled>เพิ่มลงตะกร้า</button></div>
          <NuxtLink class="button-secondary" to="/digital/memberships">กลับไปเลือกแพ็กเกจ</NuxtLink>
          <NuxtLink v-if="plans.length && data" class="button-secondary" :to="{ path: '/digital/memberships/compare', query: { ids: data.id } }">เปรียบเทียบแพ็กเกจ</NuxtLink>
          <small><StoreIcon name="shield" /> การซื้อและชำระเงินยังปิดอยู่</small>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.membership-page { max-width: 1160px; margin: 0 auto; }
.title-band { display:flex; align-items:center; gap:14px; min-height:84px; padding:14px; margin:10px 0; border:1px solid var(--border); border-radius:10px; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.title-icon,.brand-mark { display:grid; place-items:center; flex:none; border:1px solid var(--border); background:var(--surface); }
.title-icon { width:38px; height:38px; border-radius:9px; color:var(--primary-text); }
.title-band h1 { margin:0; font-size:26px; line-height:1.3; font-weight:750; }
.title-band p,.price-panel p { margin:3px 0 0; color:var(--muted); font-size:14px; }
.detail-grid { display:grid; grid-template-columns:minmax(0, 3fr) minmax(300px, 2fr); gap:12px; align-items:start; margin-top:50px; }
.detail-card,.summary-card { min-width:0; overflow:hidden; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.cover { display:flex; align-items:center; gap:16px; min-height:170px; padding:24px; color:white; background:linear-gradient(120deg,#22235e,#5344b8); }
.brand-mark { width:74px; height:74px; border-radius:10px; color:var(--primary-text); font-size:24px; font-weight:750; }
.cover h2,.cover p,.section-title,.price-panel h3 { margin:0; }
.cover h2 { font-size:26px; font-weight:750; }
.section-title { display:flex; align-items:center; gap:10px; padding:15px 17px; border-bottom:1px solid var(--border); font-size:16px; }
.section-title .store-icon,.summary-body small .store-icon { color:var(--primary-text); }
.detail-rows { margin:0; padding:0 17px; }
.detail-rows div { display:flex; justify-content:space-between; gap:16px; padding:13px 0; border-bottom:1px solid var(--border); }
.detail-rows div:last-child { border-bottom:0; }
.detail-rows dt,.summary-body small { color:var(--muted); }
.detail-rows dd { margin:0; text-align:end; font-weight:650; overflow-wrap:anywhere; }
.price-panel { padding:17px; background:var(--surface-soft); }
.price-panel h3 { font-size:21px; }
.price-panel strong { display:block; color:var(--primary-text); font-size:30px; margin-top:8px; }
.summary-body { display:grid; gap:12px; padding:17px; }
.summary-body p { margin:0; }
.plan-select { display:grid; gap:6px; font-weight:650; }
.plan-select select { width:100%; min-height:40px; padding:8px; border:1px solid var(--border); border-radius:7px; background:var(--surface); color:var(--text); font:inherit; }
.actions { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.actions .button-primary { background:var(--primary); color:white; }
.actions button:disabled { cursor:not-allowed; opacity:.65; }
.summary-body > a { text-align:center; justify-content:center; }
@media(max-width:760px) { .detail-grid { grid-template-columns:1fr; margin-top:16px; } .cover { min-height:130px; padding:16px; } .title-band h1 { font-size:22px; } }
</style>

<style scoped>
.detail-grid { margin-top:10px; }
.brand-mark { overflow:hidden; }
.brand-mark img { width:100%; height:100%; object-fit:cover; }
@media(max-width:760px) { .detail-grid { margin-top:10px; } .cover { min-height:145px; } }
</style>
