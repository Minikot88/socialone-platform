<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { useCatalogAvailability } from "~/composables/useCatalogAvailability"
import MarketActivityLink from "~/components/MarketActivityLink.vue"
import type { MembershipProduct } from '~/utils/membership'
import { productArtwork, type ProductArtworkSource } from '~/utils/product-artwork'
const formatMinorUnits = useCurrencyPrecision()
type Filter = { id:string; name:string }
type Result = { data:Array<MembershipProduct & ProductArtworkSource>; total:number }
type Field = { field_key:string; label:string; required:boolean; sensitive?:boolean; value_type:string; validation?:{options?:string[]} }
type Check = {valid:boolean; errors?:Record<string,string>}
type Price = {currency_code:string; retail_minor:string}
const { $api } = useNuxtApp()
const platformSearch=ref(''), brand=ref(''), category=ref(''), search=ref(''), searchDraft=ref(''), page=ref(1)
const productId=ref(''), planId=ref(''), comparedIds=ref<string[]>([])
const ready=ref(false), busy=ref(false)
onMounted(()=>{ready.value=true})
const {data:filters,error:filterError,refresh:refreshFilters}=await useAsyncData('membership-filters',async()=>{
  const [brands,categories]=await Promise.all([$api.getJson<Filter[]>('v1/digital/memberships/brands'),$api.getJson<Filter[]>('v1/digital/memberships/categories')])
  return {brands,categories}
})
const query=computed(()=>new URLSearchParams({page:String(page.value),pageSize:'24',sort:'name',...(brand.value?{brand:brand.value}:{}),...(category.value?{category:category.value}:{}),...(search.value?{q:search.value}:{})}).toString())
const {data,status,error,refresh}=await useAsyncData<Result>(()=>'membership-catalog:'+query.value,()=>$api.getJson<Result>('v1/digital/memberships?'+query.value))
const platforms=computed(()=>(filters.value?.brands??[]).filter(b=>b.name.toLocaleLowerCase().includes(platformSearch.value.trim().toLocaleLowerCase())))
const rows=computed(()=>data.value?.data??[])
const product=computed(()=>rows.value.find(p=>p.id===productId.value))
const plans=computed(()=>(product.value?.fromCatalogProductVariantsProductId??[]).filter(p=>!brand.value || !p.fromDigitalMembershipDetailsVariantId || !('membership_brand_id' in p.fromDigitalMembershipDetailsVariantId) || p.fromDigitalMembershipDetailsVariantId.membership_brand_id===brand.value))
const plan=computed(()=>plans.value.find(p=>p.id===planId.value))
watch(rows,items=>{if(!items.some(p=>p.id===productId.value))productId.value=items[0]?.id??''},{immediate:true})
watch(plans,items=>{if(!items.some(p=>p.id===planId.value))planId.value=items[0]?.id??''},{immediate:true})
function selectPlatform(id:string){brand.value=id;page.value=1;productId.value='';planId.value=''}
function priceText(price?:Price){return price?formatMinorUnits(price.retail_minor,price.currency_code):'—'}
const price=computed(()=>plan.value?.fromCatalogPricesVariantId?.[0])
const platformName=computed(()=>filters.value?.brands.find(b=>b.id===brand.value)?.name??plan.value?.fromDigitalMembershipDetailsVariantId?.relatedMembershipBrandId?.name??product.value?.name)
const {data:requirements,status:fieldStatus,error:fieldError,refresh:retryFields}=await useAsyncData<{id:string;fields:Field[]}>(
  ()=>'membership-fields:'+planId.value,async()=>{const id=planId.value;const result=id?await $api.getJson<{fields:Field[]}>('v1/digital/variants/'+encodeURIComponent(id)+'/input-requirements'):{fields:[]};return {id,...result}},
)
const fields=computed(()=>requirements.value?.id===planId.value?requirements.value.fields:[])
const values=ref<Record<string,string|number|boolean>>({}),check=ref<Check|null>(null),quote=ref<Price|null>(null),failure=ref('')
function clearReview(){check.value=null;quote.value=null;failure.value=''}
watch(planId,()=>{values.value={};clearReview()})
async function preview(){
  if(!ready.value||!catalogAvailable.value||busy.value||!planId.value||!price.value||fieldStatus.value!=='success')return
  const id=planId.value,currency=price.value.currency_code,target='v1/digital/variants/'+encodeURIComponent(id)
  const payload=Object.fromEntries(fields.value.filter(f=>f.value_type==='boolean'||values.value[f.field_key]!==undefined).map(f=>[f.field_key,values.value[f.field_key]??false]))
  busy.value=true;clearReview()
  try{
    const result=await $api.postJson<typeof payload,Check>(target+'/input-validation',payload)
    if(id!==planId.value)return
    check.value=result
    if(result.valid){const value=await $api.postJson<{currency_code:string},Price>(target+'/price-preview',{currency_code:currency});if(id===planId.value)quote.value=value}
  }catch{if(id===planId.value)failure.value='ตรวจสอบข้อมูลหรือราคาไม่สำเร็จ'}finally{busy.value=false}
}
const pages=computed(()=>Math.max(1,Math.ceil((data.value?.total??0)/24)))
const comparison=computed(()=>({path:'/digital/memberships/compare',query:{ids:comparedIds.value.join(',')}}))
const { available: catalogAvailable, message: availabilityMessage, canRetry: canRetryAvailability, retry: retryAvailability } = useCatalogAvailability(() => plan.value?.id ?? "")
const { locale: availabilityLocale } = useI18n()
const useEnglishAvailability = computed(() => availabilityLocale.value === 'en')
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / สมาชิกดิจิทัล / เลือกแพลตฟอร์มและแพ็กเกจ</p>
    <MarketActivityLink code="DIGITAL_SERVICES" />
    <header class="membership-header"><StoreIcon name="crown" /><div><h1 class="page-title">บริการแพลตฟอร์มสมาชิกดิจิทัล</h1><p>เลือกแพลตฟอร์มและแพ็กเกจเพื่อสั่งซื้อบริการ</p></div>
      <NuxtLink to="/orders" class="button-secondary" no-prefetch>ประวัติคำสั่งซื้อ</NuxtLink></header>
    <section class="platform-panel">
      <div class="platform-heading"><h2>เลือกแพลตฟอร์ม</h2><span>{{ platforms.length }} รายการ</span>
        <label class="platform-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg><input v-model="platformSearch" type="search" placeholder="ค้นหาแพลตฟอร์ม" aria-label="ค้นหาแพลตฟอร์ม" maxlength="120"></label></div>
      <div v-if="platforms.length" class="platform-grid"><button v-for="item in platforms" :key="item.id" type="button" :aria-pressed="brand===item.id" :disabled="!ready || busy" @click="selectPlatform(item.id)">
        <span class="platform-mark" aria-hidden="true">{{ item.name.slice(0,2) }}</span>{{ item.name }}<span class="selection-mark" aria-hidden="true">{{ brand===item.id?'✓':'' }}</span>
      </button></div>
      <template v-if="!platforms.length && !filterError && filters">
        <p class="panel-empty" role="status">{{ platformSearch ? 'ไม่พบแพลตฟอร์มตามคำค้นหา' : 'ยังไม่มีแพลตฟอร์มที่เปิดให้บริการ' }}</p>
      </template>
    </section>
    <div v-if="filterError" class="state-panel error-panel" role="alert">โหลดตัวกรองไม่สำเร็จ <button class="button-secondary" @click="refreshFilters()">ลองอีกครั้ง</button></div>

    <p v-if="status==='pending'" class="state-panel" role="status">กำลังโหลดแพ็กเกจ…</p>
    <div v-else-if="error" class="state-panel error-panel" role="alert">โหลดแพ็กเกจไม่สำเร็จ <button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div>
    <div class="member-layout">
      <div class="member-main">
        <section v-if="rows.length>1" class="member-panel"><label>เลือกสินค้า <select v-model="productId" :disabled="busy"><option v-for="item in rows" :key="item.id" :value="item.id">{{ item.name }}</option></select></label></section>
        <section class="member-panel"><h2>บัญชีสำหรับรับบริการ</h2>
          <template v-if="!plan">
            <p class="panel-empty" role="status">เลือกแพ็กเกจที่เปิดให้บริการเพื่อดูข้อมูลที่ต้องกรอก</p>
            <label class="member-field">บัญชีสำหรับรับบริการ
              <input type="text" placeholder="เลือกแพ็กเกจก่อน" disabled>
            </label>
          </template>
          <template v-else>
          <p v-if="fieldStatus==='pending'" role="status">กำลังโหลดข้อกำหนด…</p>
          <p v-else-if="fieldError" role="alert">โหลดข้อกำหนดไม่สำเร็จ <button class="button-secondary" @click="retryFields()">ลองอีกครั้ง</button></p>
          <p v-else-if="!fields.length">ไม่มีข้อมูลบัญชีที่ต้องกรอก</p>
          <form v-else id="membership-preview" @submit.prevent="preview">
            <label v-for="field in fields" :key="field.field_key" class="member-field">{{ field.label }}
              <select v-if="field.value_type==='select'" v-model="values[field.field_key]" :required="field.required" :disabled="busy" @change="clearReview"><option value="">เลือก</option><option v-for="option in field.validation?.options??[]" :key="option">{{ option }}</option></select>
              <input v-else-if="field.value_type==='boolean'" v-model="values[field.field_key]" type="checkbox" :disabled="busy" @change="clearReview">
              <input v-else-if="field.sensitive && ['integer','decimal'].includes(field.value_type)" v-model.number="values[field.field_key]" type="password" autocomplete="off" :inputmode="field.value_type==='integer'?'numeric':'decimal'" :required="field.required" :disabled="busy" @input="clearReview">
              <input v-else-if="field.sensitive" v-model="values[field.field_key]" type="password" autocomplete="off" :required="field.required" :disabled="busy" @input="clearReview">
              <input v-else-if="field.value_type==='integer'||field.value_type==='decimal'" v-model.number="values[field.field_key]" type="number" :step="field.value_type==='decimal'?'any':'1'" :required="field.required" :disabled="busy" @input="clearReview">
              <input v-else v-model="values[field.field_key]" type="text" :required="field.required" :disabled="busy" @input="clearReview">
            </label>
          </form>
          </template>
        </section>
        <section class="member-panel"><h2>เลือกแพ็กเกจ</h2><p v-if="!plans.length" class="panel-empty" role="status">ยังไม่มีแพ็กเกจที่เผยแพร่ตามตัวกรอง</p>
          <div class="plan-grid"><label v-for="item in plans" :key="item.id" :class="{selected:planId===item.id}">
            <input v-model="planId" type="radio" name="membership-plan" :value="item.id" :disabled="busy"><strong>{{ item.name }}</strong>
            <span v-if="item.fromDigitalMembershipDetailsVariantId">{{ item.fromDigitalMembershipDetailsVariantId.duration_days }} วัน</span>
            <span>{{ priceText(item.fromCatalogPricesVariantId?.[0]) }}</span>
          </label></div>
        </section>
      </div>
      <aside class="member-panel member-summary"><h2>สรุปคำสั่งซื้อ</h2><div class="summary-plan"><span v-if="product" class="platform-mark"><img v-if="productArtwork(product)" :src="productArtwork(product)" alt=""><template v-else>{{ platformName?.slice(0,2) }}</template></span><div><strong>{{ platformName || 'ยังไม่ได้เลือกแพ็กเกจ' }}</strong><small>{{ plan?.name }}</small></div></div>
        <dl><template v-if="plan?.fromDigitalMembershipDetailsVariantId"><dt>ระยะเวลา</dt><dd>{{ plan.fromDigitalMembershipDetailsVariantId.duration_days }} วัน</dd></template><dt>ราคาแพ็กเกจ</dt><dd>{{ priceText(price) }}</dd></dl>
        <p class="total">ยอดชำระ <strong>{{ priceText(quote??price) }}</strong></p>
        <p v-if="availabilityMessage" class="availability-note" role="status">{{ availabilityMessage }}
            <button v-if="canRetryAvailability" type="button" class="button-secondary" @click="retryAvailability()">{{ useEnglishAvailability ? 'Check again' : 'ตรวจสอบอีกครั้ง' }}</button>
          </p>
          <button v-if="fields.length && !fieldError" class="button-primary" type="submit" form="membership-preview" :disabled="!ready||!catalogAvailable||busy||!price||fieldStatus!=='success'">ตรวจสอบข้อมูลและราคา</button>
        <p v-if="check?.valid" role="status">ข้อมูลผ่านการตรวจสอบ</p><ul v-if="check?.errors" role="alert"><li v-for="(message,key) in check.errors" :key="key">{{ fields.find(f=>f.field_key===key)?.label??key }}: {{ message }}</li></ul>
        <p v-if="failure" role="alert">{{ failure }}</p>
        <NuxtLink v-if="product" :to="'/digital/memberships/'+product.id" class="button-secondary">รายละเอียดแพ็กเกจ</NuxtLink><small>การซื้อและชำระเงินยังปิดอยู่</small>
      </aside>
    </div>
    <details class="member-filter-details"><summary>ค้นหาและกรองแพ็กเกจ</summary>
    <form class="catalog-toolbar filters" @submit.prevent="page=1;search=searchDraft.trim()">
      <label>ค้นหาแพ็กเกจ <input v-model="searchDraft" maxlength="120"></label><button class="button-secondary" type="submit">ค้นหา</button>
      <label v-if="filters?.categories.length">หมวดหมู่ <select v-model="category" @change="page=1"><option value="">ทั้งหมด</option><option v-for="item in filters.categories" :key="item.id" :value="item.id">{{ item.name }}</option></select></label>
    </form>
    </details>
    <div v-if="rows.length" class="compare-actions"><label v-for="item in rows" :key="item.id"><input v-model="comparedIds" type="checkbox" :value="item.id" :disabled="comparedIds.length===4&&!comparedIds.includes(item.id)"> เปรียบเทียบ {{ item.name }}</label>
      <NuxtLink v-if="comparedIds.length>=2" :to="comparison" class="button-secondary">เปรียบเทียบแพ็กเกจ</NuxtLink><button v-if="comparedIds.length" class="button-secondary" @click="comparedIds=[]">ล้างรายการ</button></div>
    <nav v-if="pages>1" class="pager"><button class="button-secondary" :disabled="page<=1" @click="page--">ก่อนหน้า</button><span>{{ page }} / {{ pages }}</span><button class="button-secondary" :disabled="page>=pages" @click="page++">ถัดไป</button></nav>
  </section>
</template>

<style scoped>
.membership-header {display:flex;align-items:center;gap:12px;min-height:82px;padding:14px 18px;margin:10px 0;border:1px solid var(--border);border-radius:11px;background:linear-gradient(105deg,var(--surface),var(--surface-soft));flex-wrap:wrap}
.membership-header > .store-icon {width:38px;height:38px;padding:7px;border:1px solid var(--border);border-radius:9px;color:var(--primary-text)}
.membership-header .button-secondary {margin-left:auto}.page-title,.membership-header p,.member-panel h2 {margin:0}.membership-header p,.platform-heading span,.member-summary small {color:var(--muted);font-size:14px}
.platform-panel,.member-panel {padding:14px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}
.platform-heading {display:flex;align-items:center;gap:10px;flex-wrap:wrap}.platform-heading h2,.member-panel h2 {font-size:17px;font-weight:750}
.platform-heading input {margin-left:auto;min-height:42px;padding:0 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text)}
.platform-grid,.plan-grid {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px}
.platform-grid button,.plan-grid label {position:relative;display:flex;align-items:center;gap:10px;min-height:72px;padding:8px 32px 8px 8px;text-align:start;border:1px solid var(--border);border-radius:8px;background:var(--surface);font-weight:700;overflow-wrap:anywhere}
.platform-grid button[aria-pressed=true],.plan-grid .selected {border-color:var(--primary);box-shadow:inset 0 0 0 1px var(--primary);background:var(--surface-soft)}
.platform-mark {display:grid;place-items:center;width:54px;height:54px;flex:none;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--primary-text);font-weight:750}
.selection-mark {position:absolute;right:9px;top:9px;width:19px;height:19px;border:1px solid var(--border);border-radius:50%;text-align:center;line-height:17px}
[aria-pressed=true] .selection-mark {background:var(--primary);border-color:var(--primary);color:white}
.filters,.compare-actions,.pager {display:flex;flex-wrap:wrap;align-items:end;gap:10px;margin:10px 0}.filters label,.member-field,.member-panel > label {display:grid;gap:5px}
.filters input,.filters select,.member-field input:not([type=checkbox]),.member-field select,.member-panel select {min-height:38px;padding:6px 9px;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--text)}
.member-layout {display:grid;grid-template-columns:minmax(0,3.2fr) minmax(240px,1fr);gap:10px;align-items:start}.member-main {display:grid;gap:10px;min-width:0}.member-field {margin-top:10px}
.plan-grid label {display:grid;gap:4px;min-height:56px}.plan-grid input {position:absolute;right:8px;top:8px}.summary-plan {display:flex;align-items:center;gap:10px;padding:10px;margin:10px 0;background:var(--surface-soft);border-radius:8px}
.member-summary dl {display:grid;grid-template-columns:1fr 1fr;gap:7px}.member-summary dd {text-align:end;margin:0;font-weight:700}.total {display:flex;justify-content:space-between;padding:10px;background:var(--surface-soft)}.total strong {color:var(--primary-text);font-size:22px}
.member-summary .button-primary,.member-summary .button-secondary {display:block;width:100%;text-align:center;margin:8px 0}.member-summary small {display:block}
@media(max-width:760px){.platform-grid,.plan-grid {grid-template-columns:repeat(2,minmax(0,1fr))}.member-layout {grid-template-columns:1fr}.platform-heading input {width:100%;margin:0}}
.member-filter-details {margin:12px 0;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--surface)}
.member-filter-details summary {cursor:pointer;font-weight:700}
.availability-note { display:flex; flex-wrap:wrap; align-items:center; gap:8px; color:var(--muted); font-size:13px; }
.availability-note .button-secondary { min-height:32px; padding:4px 9px; }
.empty-platform-card {display:flex;align-items:center;gap:10px;min-height:72px;padding:8px;border:1px solid var(--border);border-radius:8px}
.empty-platform-card .platform-mark {flex:none;background:var(--surface-soft)}
.empty-platform-line {height:9px;width:32%;border-radius:4px;background:var(--surface-soft)}
</style>

<style scoped>
.platform-mark:has(img) { overflow:hidden; }
.platform-mark img { display:block; width:100%; height:100%; object-fit:cover; }
</style>

<style scoped>
.panel-empty { margin:8px 0 0; color:var(--muted); font-size:14px; }
.membership-header .page-title { font-size:22px; font-weight:750; }
.member-layout { margin-top:10px; }
@media(max-width:760px) {
  .membership-header { display:grid; grid-template-columns:38px minmax(0,1fr); align-items:start; gap:8px 10px; padding:12px; }
  .membership-header .page-title { font-size:19px; line-height:1.35; }
  .membership-header .button-secondary { grid-column:2; justify-self:start; margin:0; }
  .platform-grid button { flex-direction:column; justify-content:center; text-align:center; padding:8px 20px; min-height:100px; }
}
</style>

<style scoped>
.platform-search { position:relative; margin-left:auto; display:block; }
.platform-search svg { position:absolute; left:11px; top:12px; width:18px; height:18px; color:var(--primary-text); pointer-events:none; }
.platform-search input { padding-left:37px; }
.platform-panel:has(.panel-empty) { min-height:130px; }
@media(max-width:760px) { .platform-search { width:100%; margin:0; } .platform-search input { width:100%; } }
</style>
