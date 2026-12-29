<script setup lang="ts">
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '../../utils/nuxt-api-error'
type Language = { id: string; locale: string; name: string; native_name: string; active: boolean }
type Seo = { id: string; entity_type: string; entity_id: string; locale: string; path: string; title: string; description: string|null; canonical_url: string|null; robots: string; include_in_sitemap: boolean; status: string }
type PagedSeo = { data: Seo[]; total: number }
const route = useRoute()
const { $api } = useNuxtApp()
const seoPageSize = 25
const seoPage = ref(1)
const seoListHeading = ref<HTMLHeadingElement>()
const readNotice = ref<HTMLElement>()
const retryReadsButton = ref<HTMLButtonElement>()
const { data: languages, status: languageStatus, error: languageError, refresh: refreshLanguages } = await useAsyncData<Language[]>('admin-languages',
  () => $api.getJson<Language[]>('v1/system/languages').catch(asNuxtApiError),
)
const { data: seo, status: seoStatus, error: seoError, refresh: refreshSeo } = await useAsyncData<PagedSeo>('admin-seo',
  () => $api.getJson<PagedSeo>(`v1/content/admin/seo?page=${seoPage.value}&pageSize=${seoPageSize}`).catch(asNuxtApiError),
)
const hasNextSeoPage = computed(() => seoPage.value * seoPageSize < (seo.value?.total ?? 0))
const readError = computed(() => {
  const codes = [languageError.value?.statusCode, seoError.value?.statusCode]
  if (codes.includes(401)) return 401
  if (codes.includes(403)) return 403
  return languageError.value || seoError.value ? 500 : null
})
async function retryReads() {
  const hadFocus = document.activeElement === retryReadsButton.value
  await Promise.all([languageError.value && refreshLanguages(), seoError.value && refreshSeo()])
  await restoreReadFocus(hadFocus)
}
const language=reactive({locale:'',name:'',nativeName:''});const form=reactive({entity_type:'page',entity_id:'',locale:'',path:'',title:'',description:'',canonical_url:'',robots:'index,follow',include_in_sitemap:false,status:'draft',ogTitle:'',ogDescription:''});const busy=ref(false);const message=ref('');const failed=ref(false)

async function restoreReadFocus(hadFocus: boolean) {
  await nextTick()
  if (hadFocus && document.activeElement === document.body) {
    (retryReadsButton.value ?? readNotice.value ?? seoListHeading.value)?.focus()
  }
}

async function changeSeoPage(direction: -1 | 1, event: MouseEvent) {
  if (busy.value || seoStatus.value !== 'success') return
  if (direction === -1 ? seoPage.value <= 1 : !hasNextSeoPage.value) return
  const hadFocus = document.activeElement === event.currentTarget || document.activeElement === document.body
  seoPage.value += direction
  await refreshSeo()
  await restoreReadFocus(hadFocus)
}
const activeLanguages = computed(() => languages.value?.filter(item => item.active) ?? [])
const hasActiveSeoLocale = computed(() => activeLanguages.value.some(item => item.locale === form.locale))
let loadedSeoLocales = false
watch(activeLanguages, choices => {
  if (!languages.value) return
  if (!loadedSeoLocales) {
    loadedSeoLocales = true
    if (choices.some(item => item.locale === 'th-TH')) form.locale = 'th-TH'
    return
  }
  if (!hasActiveSeoLocale.value) form.locale = ''
}, { immediate: true })
async function run(task: () => Promise<unknown>, success: string, refresh: () => Promise<unknown>) {
  if (busy.value) return false
  busy.value = true
  message.value = ''
  failed.value = false
  try {
    await task()
    message.value = success
    await refresh()
    return true
  } catch (cause) {
    failed.value = true
    message.value = cause instanceof ApiRequestError ? cause.message : 'เชื่อมต่อระบบไม่ได้'
    return false
  } finally {
    busy.value = false
  }
}
async function createLanguage() {
  const saved = await run(() => $api.postJson('v1/system/languages', { ...language, active: false }), 'เพิ่มภาษาแบบปิดใช้งานแล้ว', refreshLanguages)
  if (saved) Object.assign(language, { locale: '', name: '', nativeName: '' })
}
async function toggleLanguage(item:Language){if(!confirm(`ยืนยันการ${item.active?'ปิด':'เปิด'}ภาษา ${item.locale}?`))return;await run(()=>$api.patchJson(`v1/system/languages/${encodeURIComponent(item.id)}`,{active:!item.active}),'บันทึกภาษาแล้ว',refreshLanguages)}
async function createSeo() {
  if (!hasActiveSeoLocale.value) return
  await run(() => $api.postJson('v1/content/admin/seo', {
    entity_type: form.entity_type,
    entity_id: form.entity_id,
    locale: form.locale,
    path: form.path,
    title: form.title,
    description: form.description || null,
    canonical_url: form.canonical_url || null,
    robots: form.robots,
    open_graph: {
      ...(form.ogTitle ? { title: form.ogTitle } : {}),
      ...(form.ogDescription ? { description: form.ogDescription } : {}),
    },
    include_in_sitemap: false,
    status: 'draft',
  }), 'สร้าง SEO metadata แล้ว', refreshSeo)
}
async function patchSeo(item:Seo,patch:Record<string,unknown>){if((patch.status==='published'||patch.include_in_sitemap===true)&&!confirm('ยืนยันการเผยแพร่/เพิ่ม Sitemap หรือไม่?'))return;await run(()=>$api.patchJson(`v1/content/admin/seo/${encodeURIComponent(item.id)}`,patch),'บันทึก SEO แล้ว',refreshSeo)}
function changeSeoSelect(item: Seo, field: 'robots' | 'status', event: Event) {
  const input = event.target as HTMLSelectElement
  const value = input.value
  input.value = item[field]
  if (value !== item[field]) void patchSeo(item, { [field]: value })
}
function changeSitemap(item: Seo, event: Event) {
  const input = event.target as HTMLInputElement
  const checked = input.checked
  input.checked = item.include_in_sitemap
  if (checked !== item.include_in_sitemap) void patchSeo(item, { include_in_sitemap: checked })
}
</script>
<template>
  <AdminWorkspace><section class="admin-page" data-v49-screen="96"><p class="breadcrumb"><NuxtLink to="/admin">ผู้ดูแล</NuxtLink> / ภาษาและ SEO</p><span class="eyebrow">ADMIN · V49 #96</span><h1>ภาษาและ SEO</h1><p class="page-intro">จัดการภาษา, metadata, canonical, indexing และ sitemap โดยไม่เผยแพร่ Draft หรือ Admin page</p><div v-if="languageStatus==='pending'||seoStatus==='pending'" class="state-panel" role="status">กำลังโหลด…</div><div v-else-if="readError" ref="readNotice" class="state-panel error-panel" role="alert" tabindex="-1">
  <template v-if="readError === 401">
    <strong>เข้าสู่ระบบด้วยบัญชีผู้ดูแล</strong>
    <NuxtLink :to="{ path: '/auth/login', query: { returnTo: route.path } }">เข้าสู่ระบบ</NuxtLink>
  </template>
  <strong v-else-if="readError === 403">บัญชีนี้ไม่มีสิทธิ์จัดการภาษาและ SEO</strong>
  <template v-else>โหลดข้อมูลไม่สำเร็จ <button ref="retryReadsButton" class="button-secondary" type="button" @click="retryReads">ลองอีกครั้ง</button></template>
</div><template v-else><section class="admin-card"><h2>ภาษา</h2><div class="language-list"><button v-for="item in languages" :key="item.id" class="language-chip" :disabled="busy" @click="toggleLanguage(item)">{{item.locale}} · {{item.native_name}} · {{item.active?'active':'inactive'}}</button></div><form class="form-grid" @submit.prevent="createLanguage"><label>Locale<input v-model.trim="language.locale" placeholder="th-TH" required></label><label>ชื่อ<input v-model.trim="language.name" required></label><label>ชื่อท้องถิ่น<input v-model.trim="language.nativeName" required></label><button class="form-submit" :disabled="busy">เพิ่มแบบ Inactive</button></form></section><form class="admin-card" @submit.prevent="createSeo"><h2>สร้าง SEO metadata</h2><div class="form-grid"><label>Entity type<input v-model.trim="form.entity_type" required></label><label>Entity UUID<input v-model.trim="form.entity_id" required></label><label>Locale<select v-model="form.locale" required :disabled="busy || !activeLanguages.length"><option value="" disabled>{{ activeLanguages.length ? 'เลือกภาษาที่เปิดใช้งาน' : 'ไม่มีภาษาที่เปิดใช้งาน' }}</option><option v-for="item in activeLanguages" :key="item.id" :value="item.locale">{{item.locale}}</option></select></label><label>Path<input v-model.trim="form.path" placeholder="/about" required></label><label>Title<input v-model.trim="form.title" maxlength="200" required></label><label>Canonical HTTPS<input v-model.trim="form.canonical_url"></label></div><label>Description<textarea v-model="form.description" maxlength="500" rows="3" /></label><div class="form-grid"><label>Robots<select v-model="form.robots"><option>index,follow</option><option>noindex,follow</option><option>noindex,nofollow</option></select></label><span class="admin-note">รายการใหม่จะถูกบันทึกเป็น Draft</span></div><div class="form-grid"><label>OG title<input v-model.trim="form.ogTitle"></label><label>OG description<input v-model.trim="form.ogDescription"></label></div><button class="form-submit" :disabled="busy || !hasActiveSeoLocale">บันทึก Metadata</button></form><section class="admin-card">
  <h2 ref="seoListHeading" tabindex="-1">Metadata ที่บันทึกไว้ ({{ seo?.total ?? 0 }})</h2>
  <nav v-if="seoPage > 1 || hasNextSeoPage" class="seo-pagination" aria-label="แบ่งหน้า SEO metadata">
    <button type="button" class="button-secondary" :disabled="busy || seoPage <= 1" @click="changeSeoPage(-1, $event)">ก่อนหน้า</button>
    <span role="status">หน้า {{ seoPage }} · {{ seo?.total ?? 0 }} รายการ</span>
    <button type="button" class="button-secondary" :disabled="busy || !hasNextSeoPage" @click="changeSeoPage(1, $event)">ถัดไป</button>
  </nav>
<p v-if="!seo?.data.length" class="admin-note">ยังไม่มี SEO metadata จริง</p><article v-for="item in seo?.data" :key="item.id" class="seo-row"><div><strong>{{item.title}}</strong><small>{{item.locale}} · {{item.path}} · {{item.status}}</small></div><select :aria-label="`Robots สำหรับ ${item.title} (${item.locale} ${item.path})`" :value="item.robots" :disabled="busy" @change="changeSeoSelect(item, 'robots', $event)"><option>index,follow</option><option>noindex,follow</option><option>noindex,nofollow</option></select><select :aria-label="`สถานะสำหรับ ${item.title} (${item.locale} ${item.path})`" :value="item.status" :disabled="busy" @change="changeSeoSelect(item, 'status', $event)"><option>draft</option><option>published</option><option>archived</option></select><label><input type="checkbox" :checked="item.include_in_sitemap" :disabled="busy" @change="changeSitemap(item, $event)"> Sitemap</label></article></section><p v-if="message" :class="failed?'form-error':'form-success'" role="status">{{message}}</p></template><AdminLegalContentManager v-if="readError !== 401" /></section>  </AdminWorkspace>
</template>
<style scoped>.admin-page{max-width:1080px;margin:auto}.admin-card{margin:16px 0;padding:18px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}.admin-card h2{margin-top:0;font-size:18px}.form-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.admin-card label{display:grid;min-inline-size:0;gap:6px;margin:9px 0;font-size:13px}.admin-card input,.admin-card select,.admin-card textarea{min-inline-size:0;max-inline-size:100%;padding:9px 11px;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--text);font:inherit}.language-list{display:flex;flex-wrap:wrap;gap:8px}.language-chip{padding:8px;border:1px solid var(--border);border-radius:999px;background:var(--surface-soft);color:var(--text)}.seo-pagination{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:12px 0}
.seo-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,150px) minmax(0,120px) auto;gap:10px;align-items:center;padding:12px 0;border-bottom:1px solid var(--border)}.seo-row>div{min-inline-size:0;overflow-wrap:anywhere}.seo-row small{display:block;color:var(--muted)}.form-submit{min-height:40px;padding:0 15px;border:0;border-radius:8px;background:var(--primary);color:#fff;font-weight:700}.form-error{color:#b42318}.form-success{color:#176b45}.admin-note{color:var(--muted)}@media(max-width:760px){.form-grid,.seo-row{grid-template-columns:minmax(0,1fr)}}</style>
