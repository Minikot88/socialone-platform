<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { ApiRequestError } from '@socialone/api-client'
import type { MembershipProduct, MembershipPlan } from '~/utils/membership'
const formatMinorUnits = useCurrencyPrecision()

const route = useRoute()
const { $api } = useNuxtApp()
const ids = computed(() => [...new Set(String(route.query.ids ?? '').split(',')
  .map(id => id.trim().toLowerCase())
  .filter(id => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u.test(id)))].slice(0, 4))
const ready = ref(false)
onMounted(() => { ready.value = true })
const { data, status, refresh } = await useAsyncData(
  () => 'membership-compare:' + ids.value.join(','),
  async () => {
    const results = await Promise.allSettled(ids.value.map(id => $api.getJson<MembershipProduct>(`v1/digital/memberships/${id}`)))
    return {
      products: results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []),
      failed: results.some(result => result.status === 'rejected' &&
        !(result.reason instanceof ApiRequestError && result.reason.status === 404)),
    }
  },
)
const products = computed(() => data.value?.products ?? [])
type Option = { product: MembershipProduct; plan?: MembershipPlan; brand: string }
const options = computed<Option[]>(() => products.value.flatMap(product => {
  const plans = product.fromCatalogProductVariantsProductId ?? []
  if (!plans.length) return [{ product, brand: product.name }]
  return plans.map(plan => ({ product, plan, brand: plan.fromDigitalMembershipDetailsVariantId?.relatedMembershipBrandId?.name ?? product.name }))
}))
const heading = computed(() => {
  const brands = [...new Set(options.value.map(option => option.brand))]
  return brands.length === 1 ? brands[0] : 'แพ็กเกจสมาชิกดิจิทัล'
})
function priceText(plan?: MembershipPlan) {
  const price = plan?.fromCatalogPricesVariantId?.[0]
  return price ? formatMinorUnits(price.retail_minor, price.currency_code) : 'ยังไม่มีราคาที่เผยแพร่'
}
</script>

<template>
  <section class="page-wrap membership-page">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / <NuxtLink to="/digital/memberships">สมาชิกดิจิทัล</NuxtLink> / เปรียบเทียบแพ็กเกจ</p>
    <header class="title-band"><span class="title-icon"><StoreIcon name="crown" /></span><div><h1>เปรียบเทียบแพ็กเกจ</h1><p>Plan Comparison</p></div></header>
    <p v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดแพ็กเกจ…</p>
    <template v-else>
      <div v-if="data?.failed" class="state-panel error-panel" role="alert">
        {{ products.length ? 'โหลดแพ็กเกจได้บางรายการ' : 'โหลดแพ็กเกจไม่สำเร็จ' }}
        <button type="button" class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
      </div>
      <p v-else-if="products.length && products.length < ids.length" class="state-panel" role="status">บางแพ็กเกจไม่พร้อมแสดง</p>
      <template v-if="options.length">
        <header class="compare-heading"><span class="brand-mark" aria-hidden="true">{{ heading?.slice(0, 2).toUpperCase() }}</span>
          <div><strong>{{ heading }}</strong><p>{{ options.length }} ตัวเลือกเปรียบเทียบ</p></div>
          <NuxtLink class="button-secondary" to="/digital/memberships">กลับไปเลือก</NuxtLink>
        </header>
        <div class="compare-grid">
          <article v-for="(option, index) in options" :key="option.product.id + ':' + (option.plan?.id ?? '')" :class="{ first: index === 0 }">
            <div class="card-cover"><span class="brand-mark" aria-hidden="true">{{ option.brand.slice(0, 2).toUpperCase() }}</span></div>
            <div class="card-body"><h2>{{ option.plan?.name ?? option.product.name }}</h2><p class="brand-name">{{ option.brand }}</p>
              <div class="price"><strong>{{ priceText(option.plan) }}</strong><small>ราคาแพ็กเกจที่เผยแพร่</small></div>
              <dl><div><dt>แพ็กเกจ</dt><dd>{{ option.plan?.name ?? option.product.name }}</dd></div>
                <div><dt>แพลตฟอร์ม</dt><dd>{{ option.brand }}</dd></div>
                <div v-if="option.plan?.fromDigitalMembershipDetailsVariantId"><dt>ระยะเวลา</dt><dd>{{ option.plan.fromDigitalMembershipDetailsVariantId.duration_days }} วัน</dd></div>
              </dl>
              <NuxtLink :class="index === 0 ? 'button-primary' : 'button-secondary'" :to="{ path: '/digital/memberships/' + option.product.id, query: option.plan ? { plan: option.plan.id } : {} }">ดูรายละเอียด</NuxtLink>
            </div>
          </article>
        </div>
        <p class="disclaimer"><StoreIcon name="shield" /> การซื้อและชำระเงินยังปิดอยู่</p>
      </template>
      <section v-else-if="!data?.failed" aria-label="การเปรียบเทียบแพ็กเกจ">
        <header class="compare-heading"><span class="brand-mark" aria-hidden="true"><StoreIcon name="crown" /></span>
          <div><strong>ยังไม่มีแพ็กเกจสำหรับเปรียบเทียบ</strong><p role="status">{{ ids.length ? 'ไม่พบแพ็กเกจที่เผยแพร่สำหรับเปรียบเทียบ' : 'เลือกแพ็กเกจจากแค็ตตาล็อกเพื่อเปรียบเทียบ' }}</p></div>
          <NuxtLink class="button-secondary" to="/digital/memberships">กลับไปเลือก</NuxtLink>
        </header>
        <div class="compare-grid" aria-hidden="true">
          <article v-for="slot in 4" :key="slot" class="empty-card">
            <div class="card-cover"><span class="brand-mark"><StoreIcon name="crown" /></span></div>
            <div class="card-body"><h2>ยังไม่ได้เลือกแพ็กเกจ</h2><p class="brand-name">—</p>
              <div class="price"><strong>—</strong><small>ราคาแพ็กเกจที่เผยแพร่</small></div>
              <dl><div><dt>แพ็กเกจ</dt><dd>—</dd></div><div><dt>แพลตฟอร์ม</dt><dd>—</dd></div><div><dt>ระยะเวลา</dt><dd>—</dd></div></dl>
              <span class="empty-action">—</span>
            </div>
          </article>
        </div>
      </section>
      <NuxtLink v-else class="button-secondary" to="/digital/memberships">กลับไปเลือกแพ็กเกจ</NuxtLink>
    </template>
  </section>
</template>

<style scoped>
.membership-page { max-width:1160px; margin:0 auto; }
.title-band,.compare-heading { display:flex; align-items:center; gap:14px; padding:14px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.title-band { min-height:84px; margin:10px 0; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.title-icon,.brand-mark { display:grid; place-items:center; flex:none; border:1px solid var(--border); background:var(--surface); color:var(--primary-text); }
.title-icon { width:38px; height:38px; border-radius:9px; }
.title-band h1 { margin:0; font-size:26px; line-height:1.3; font-weight:750; }
.title-band p,.compare-heading p,.brand-name,.price small,.disclaimer { margin:3px 0 0; color:var(--muted); font-size:14px; }
.compare-heading { margin-bottom:12px; }
.compare-heading .brand-mark { width:46px; height:46px; }
.compare-heading a { margin-left:auto; }
.brand-mark { width:62px; height:62px; border-radius:10px; font-size:20px; font-weight:750; }
.compare-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; }
.compare-grid article { display:flex; flex-direction:column; min-width:0; overflow:hidden; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.compare-grid article.first { border-color:var(--primary); box-shadow:0 0 0 1px var(--primary); }
.card-cover { min-height:115px; display:grid; place-items:center; background:linear-gradient(120deg,var(--surface-soft),var(--surface)); border-bottom:1px solid var(--border); }
.card-body { display:flex; flex-direction:column; flex:1; padding:14px; overflow-wrap:anywhere; }
.card-body h2 { font-size:17px; margin:0; font-weight:700; }
.price { display:grid; gap:2px; padding:22px 0 12px; border-bottom:1px solid var(--border); }
.price strong { color:var(--primary-text); font-size:25px; }
.card-body dl { flex:1; margin:10px 0 14px; }
.card-body dl div { padding:8px 0; border-bottom:1px solid var(--border); }
.card-body dt { color:var(--muted); font-size:13px; }
.card-body dd { font-weight:650; margin:3px 0 0; }
.card-body a { justify-content:center; text-align:center; }
.empty-action { display:block; text-align:center; padding:9px; border:1px solid var(--border); border-radius:7px; color:var(--muted); }
.card-body .button-primary { background:var(--primary); color:white; }
.disclaimer { display:flex; align-items:center; gap:6px; margin:12px 0; }
@media(max-width:900px) { .compare-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:500px) { .compare-grid { grid-template-columns:1fr; } .title-band h1 { font-size:22px; } .compare-heading { flex-wrap:wrap; } }
</style>
