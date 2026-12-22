<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { RouterLink, routeLocationKey } from 'vue-router'
import PreviewShell from '../preview/PreviewShell.vue'
import { marketSections } from '../preview/market-data'
import { customerSections } from '../preview/customer-data'
import { adminSections } from '../preview/admin-data'
import { contentSections } from '../preview/content-data'
import V49CustomerPortal from './V49CustomerPortal.vue'
import V49HomeView from './V49HomeView.vue'
import V49StatusScreen from './V49StatusScreen.vue'
import V49UtilityMarket from './V49UtilityMarket.vue'
import V49WorkflowScreen from './V49WorkflowScreen.vue'
import { useV49MockStore } from './mock-store'
import { v49Screen, v49Screens } from './screen-registry'
import { useV49Theme } from './theme'
import type { V49Market } from './types'
import './v49.css'

type AdminRow = { id: string; name: string; status: 'ร่าง' | 'เผยแพร่'; updated: string; market?: V49Market; priceMinor?: number }

const props = defineProps<{ screenId?: number; diagnostics?: boolean }>()
const route = inject(routeLocationKey, null)
const resolvedId = computed(() => props.screenId ?? Number(route?.params.screenId))
const screen = computed(() => v49Screen(resolvedId.value))
const previous = computed(() => screen.value && v49Screen(screen.value.id - 1))
const next = computed(() => screen.value && v49Screen(screen.value.id + 1))
const workflowPath = computed(() => screen.value ? `/preview/${screen.value.section}/${screen.value.page}` : '/preview/v49')
const store = useV49MockStore()
const notice = ref('')
const search = ref('')
watch(() => [resolvedId.value, route?.query.q] as const, ([id, query]) => {
  if (id === 2) search.value = typeof query === 'string' ? query : ''
}, { immediate: true })
const adminSearch = ref('')
const adminStatusFilter = ref<'all' | 'ร่าง' | 'เผยแพร่'>('all')
const extraRows = ref<AdminRow[]>([])
const adminFormOpen = ref(false)
const editingId = ref('')
const recordName = ref('')
const recordPrice = ref(99)
let recordSequence = 0
const supportSubject = ref('')
const supportDetail = ref('')
const supportAttachment = ref<File>()
const activityPreviewUrl = ref('')
const adminRole = ref<'admin' | 'support' | 'customer'>('admin')
const { theme, toggleTheme } = useV49Theme()
const previewSections = [
  { id: 'home', label: 'หน้าหลัก', pages: [{ id: 'overview', label: 'ภาพรวม' }, { id: 'search', label: 'ค้นหา' }] },
  ...marketSections, ...customerSections, ...adminSections, ...contentSections,
]
const shellPageAliases: Readonly<Record<string, string>> = {
  'stories/activities': 'events', 'stories/activity-detail': 'events', 'stories/reviews': 'articles',
  'stories/article': 'news', 'stories/skin-detail': 'skins', 'help/overview': 'faq',
  'customer/reset': 'recovery', 'customer/two-factor': 'verification', 'customer/expired': 'entry',
  'customer/payment': 'checkout', 'customer/transactions': 'history', 'customer/refunds': 'history',
  'customer/support-create': 'support', 'customer/support-detail': 'support',
  'admin/order-detail': 'orders', 'admin/sync': 'sync-pricing', 'admin/games': 'catalog',
  'admin/packages': 'catalog', 'admin/social-catalog': 'catalog', 'admin/service-approval': 'catalog',
  'admin/accounts': 'catalog', 'admin/gear': 'affiliate', 'admin/memberships': 'affiliate',
  'admin/partners': 'affiliate', 'admin/feeds': 'affiliate', 'admin/pricing': 'sync-pricing',
  'admin/finance': 'wallet', 'admin/activities': 'promotions', 'admin/seo': 'translation-seo',
  'admin/health': 'system', 'admin/settings': 'system', 'admin/mobile': 'catalog', 'admin/prepaid': 'catalog',
}
const shellPage = computed(() => {
  if (!screen.value) return 'overview'
  return shellPageAliases[`${screen.value.section}/${screen.value.page}`] ?? screen.value.page
})

const isHome = computed(() => !!screen.value && [1, 3, 4, 5].includes(screen.value.id))
const isMarket = computed(() => !!screen.value && ['games', 'social', 'accounts', 'gear', 'memberships'].includes(screen.value.section))
const isUtility = computed(() => screen.value?.section === 'mobile' || screen.value?.section === 'prepaid')
const utilityMarket = computed<'mobile' | 'prepaid'>(() => screen.value?.section === 'prepaid' ? 'prepaid' : 'mobile')
const isStatus = computed(() => !!screen.value && (screen.value.section === 'system' || [10, 11, 12, 35].includes(screen.value.id)))
const isAdmin = computed(() => screen.value?.role === 'admin')
const needsTitle = computed(() => {
  const id = screen.value?.id ?? 0
  return (id >= 3 && id <= 5) || (id >= 10 && id <= 12) || id === 35 ||
    (id >= 37 && id <= 53) || (id >= 61 && id <= 106) || id >= 109
})

const adminMarketMap: Readonly<Record<number, V49Market>> = {
  79: 'games', 80: 'games', 81: 'social', 82: 'social', 83: 'accounts', 84: 'gear', 85: 'memberships', 109: 'mobile', 110: 'prepaid',
}

const domainRows = computed<AdminRow[]>(() => {
  const id = screen.value?.id ?? 0
  if (id === 73 || id === 74) {
    return [...store.repositories.orders.list().map(o => ({
      id: o.id,
      name: `${o.payment.toUpperCase()} · ฿${(o.totalMinor / 100).toFixed(2)} (${o.status})`,
      status: o.status === 'completed' ? ('เผยแพร่' as const) : ('ร่าง' as const),
      updated: o.createdAt.slice(0, 10),
    })), ...extraRows.value]
  }
  if (id === 92) {
    return [...store.repositories.activities.list().map(a => ({
      id: a.id, name: a.title, status: a.status === 'published' ? ('เผยแพร่' as const) : ('ร่าง' as const), updated: a.endDate,
    })), ...extraRows.value]
  }
  if (id === 98) {
    return [...store.repositories.support.list().map(t => ({
      id: t.id,
      name: `${t.subject}${t.attachment ? ` [${t.attachment.name}]` : ''}`,
      status: t.status === 'open' ? ('ร่าง' as const) : ('เผยแพร่' as const),
      updated: t.createdAt.slice(0, 10),
    })), ...extraRows.value]
  }
  if (id === 100) {
    return [...store.repositories.admin.auditLogs().map(l => ({
      id: l.id, name: `${l.action} → ${l.target} (${l.actor})`, status: 'เผยแพร่' as const, updated: l.createdAt.slice(0, 10),
    })), ...extraRows.value]
  }
  const market = adminMarketMap[id]
  const catalogRows = store.repositories.catalog.list(market).map(item => ({
    id: item.id,
    name: `${item.title} · ฿${(item.priceMinor / 100).toFixed(2)}`,
    status: item.published ? ('เผยแพร่' as const) : ('ร่าง' as const),
    updated: '21 ธ.ค. 2569',
    market: item.market,
    priceMinor: item.priceMinor,
  }))
  return [...catalogRows, ...extraRows.value]
})

const rows = computed(() => {
  const q = adminSearch.value.trim().toLowerCase()
  return domainRows.value.filter(r =>
    (adminStatusFilter.value === 'all' || r.status === adminStatusFilter.value) &&
    (!q || `${r.id} ${r.name}`.toLowerCase().includes(q)),
  )
})

const filteredScreens = computed(() => {
  const needle = search.value.trim().toLocaleLowerCase('th')
  return needle ? v49Screens.filter(item => item.role === 'user' && `${item.id} ${item.title} ${item.titleEn}`.toLocaleLowerCase('th').includes(needle)).slice(0, 12) : []
})
const searchItems = computed(() => {
  const needle = search.value.trim().toLocaleLowerCase('th')
  return needle ? store.repositories.catalog.listPublished().filter(item =>
    `${item.title} ${item.description} ${item.category ?? ''}`.toLocaleLowerCase('th').includes(needle)) : []
})
const marketScreenIds: Readonly<Record<V49Market, number>> = {
  games: 7, social: 15, accounts: 19, gear: 23, memberships: 27, mobile: 107, prepaid: 108,
}

const adminSummary = computed(() => ({
  orders: store.repositories.orders.list().length,
  balance: `฿${(store.repositories.wallet.balanceMinor() / 100).toFixed(2)}`,
  catalogCount: store.repositories.catalog.list().length,
  tickets: store.repositories.support.list().length,
}))

function openAdd() { editingId.value = ''; recordName.value = ''; recordPrice.value = 99; adminFormOpen.value = true; notice.value = '' }
function openEdit(row: AdminRow) { editingId.value = row.id; recordName.value = row.name; adminFormOpen.value = true; notice.value = '' }
function saveRecord() {
  const name = recordName.value.trim()
  if (!name) return
  if (editingId.value) {
    const extra = extraRows.value.find(item => item.id === editingId.value)
    if (extra) {
      extra.name = name
      extra.updated = 'เมื่อสักครู่'
    } else {
      store.repositories.catalog.update(editingId.value, { title: name })
    }
  } else {
    const id = `V49-NEW-${++recordSequence}`
    extraRows.value.push({ id, name, status: 'ร่าง', updated: 'เมื่อสักครู่' })
    const market = adminMarketMap[screen.value?.id ?? 0] ?? 'games'
    store.repositories.catalog.create({ market, title: name, priceMinor: Math.max(100, Math.round(recordPrice.value * 100)), published: false })
  }
  adminFormOpen.value = false
  notice.value = 'บันทึกรายการตัวอย่างแล้ว'
}
function publish(row: AdminRow) {
  const extra = extraRows.value.find(item => item.id === row.id)
  if (extra) {
    extra.status = extra.status === 'เผยแพร่' ? 'ร่าง' : 'เผยแพร่'
  } else if (screen.value?.id === 92) {
    store.repositories.activities.setStatus(row.id, row.status === 'เผยแพร่' ? 'paused' : 'published')
  } else if (screen.value?.id === 73 || screen.value?.id === 74) {
    store.repositories.orders.advanceStatus(row.id, row.status === 'เผยแพร่' ? 'pending' : 'completed')
  } else {
    store.repositories.catalog.togglePublish(row.id)
  }
  notice.value = `เปลี่ยนสถานะ ${row.id} แล้ว`
}
function remove(row: AdminRow) {
  if (typeof confirm === 'function' && !confirm(`ลบ ${row.name} หรือไม่`)) return
  if (extraRows.value.some(item => item.id === row.id)) {
    extraRows.value = extraRows.value.filter(item => item.id !== row.id)
  } else if (screen.value?.id === 92) {
    store.repositories.activities.remove(row.id)
  } else {
    store.repositories.catalog.remove(row.id)
  }
  notice.value = 'ลบรายการตัวอย่างแล้ว'
}
function inspectAttachment(ticketId: string) {
  const res = store.repositories.support.openAttachment(ticketId, adminRole.value)
  notice.value = res.ok ? `เปิดไฟล์แนบ: ${res.value.name} (${res.value.type})` : `ปฏิเสธการเข้าถึง: ${res.code}`
}
function chooseActivityImage(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    notice.value = 'รองรับเฉพาะไฟล์ PNG, JPEG หรือ WEBP'
    return
  }
  activityPreviewUrl.value = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : file.name
  notice.value = `เตรียมอัปโหลดรูปกิจกรรม ${file.name} แล้ว (ตัวอย่างใน Frontend)`
}
function chooseAttachment(event: Event) { supportAttachment.value = (event.target as HTMLInputElement).files?.[0] }
function submitSupport() {
  const file = supportAttachment.value
  const result = store.repositories.support.createTicket({
    requestId: `canonical-ticket-${store.repositories.support.list().length + 1}`,
    subject: supportSubject.value,
    detail: supportDetail.value,
    attachment: file ? { name: file.name, type: file.type, size: file.size } : undefined,
  })
  notice.value = result.ok ? `${result.value.id} · ${result.value.attachment?.name || 'ไม่มีไฟล์'} · ${result.value.attachment ? 'แนบแล้ว' : 'สร้างแล้ว'}` : `ไม่สามารถสร้างคำร้อง: ${result.code}`
}
</script>

<template>
  <PreviewShell v-if="screen" :section="screen.section" :page="shellPage" :sections="previewSections" :data-canonical-screen="screen.id" :data-role="screen.role">
  <section class="v49-canonical" :class="{ 'v49-canonical--diagnostics': diagnostics }" :data-v49-theme="theme">
    <nav v-if="diagnostics" class="v49-canonical__rail" aria-label="Canonical screen navigation">
      <RouterLink to="/preview/v49">110 หน้าจอ</RouterLink>
      <RouterLink v-if="previous" :to="previous.path">← {{ previous.id }}</RouterLink>
      <span>{{ screen.id }} / 110</span>
      <RouterLink v-if="next" :to="next.path">{{ next.id }} →</RouterLink>
      <button type="button" data-action="toggle-theme" :aria-pressed="theme === 'dark'" @click="toggleTheme">
        {{ theme === 'dark' ? 'โหมดสว่าง' : 'โหมดมืด' }}
      </button>
    </nav>
    <header v-if="diagnostics" class="v49-canonical__heading">
      <p>SocialOne V49 · {{ screen.role === 'admin' ? 'Admin' : 'User' }}</p>
      <h1>{{ screen.title }}</h1>
      <p lang="en">{{ screen.titleEn }}</p>
      <RouterLink :to="workflowPath" data-action="open-workflow">เปิด workflow เต็มของหน้านี้</RouterLink>
    </header>
    <header v-if="needsTitle && !diagnostics" class="v49-page-heading">
      <p>SocialOne · {{ isAdmin ? 'Admin' : 'Marketplace' }}</p>
      <h1>{{ screen.title }}</h1>
    </header>

    <V49HomeView v-if="isHome" :screen="screen" />
    <V49StatusScreen v-else-if="isStatus" :screen="screen" />
    <V49UtilityMarket v-else-if="isUtility" :market="utilityMarket" :page="screen.page" />
    <V49WorkflowScreen v-else-if="isMarket" :screen="screen" />

    <section v-else-if="isAdmin" class="v49-admin">
      <div v-if="screen.id === 72 || screen.id === 89 || screen.id === 99" class="v49-admin__kpis">
        <article><strong>คำสั่งซื้อจำลอง</strong><span>{{ adminSummary.orders }}</span></article>
        <article><strong>ยอด Wallet Fixture</strong><span>{{ adminSummary.balance }}</span></article>
        <article><strong>รายการ Catalog</strong><span>{{ adminSummary.catalogCount }}</span></article>
        <article><strong>คำร้อง Support</strong><span>{{ adminSummary.tickets }}</span></article>
      </div>

      <div class="v49-admin__toolbar">
        <label>ค้นหา<input v-model="adminSearch" type="search" placeholder="ค้นหารายการ"></label>
        <label>สถานะ<select v-model="adminStatusFilter"><option value="all">ทั้งหมด</option><option value="ร่าง">ร่าง</option><option value="เผยแพร่">เผยแพร่</option></select></label>
        <button type="button" data-action="add-record" @click="openAdd">เพิ่มรายการ</button>
      </div>

      <div v-if="screen.id === 92" class="v49-admin__upload">
        <label>อัปโหลดรูปโปสเตอร์กิจกรรม (PNG/JPG/WEBP)<input type="file" accept="image/png,image/jpeg,image/webp" @change="chooseActivityImage"></label>
        <img v-if="activityPreviewUrl && activityPreviewUrl.startsWith('blob:')" :src="activityPreviewUrl" alt="ตัวอย่างโปสเตอร์กิจกรรม">
      </div>

      <div v-if="screen.id === 98" class="v49-admin__toolbar">
        <label>จำลองสิทธิ์ตรวจไฟล์แนบ
          <select v-model="adminRole">
            <option value="admin">Admin (อนุญาต)</option>
            <option value="support">Support (อนุญาต)</option>
            <option value="customer">Customer (ปฏิเสธ)</option>
          </select>
        </label>
        <button v-for="t in store.repositories.support.list()" :key="t.id" type="button" @click="inspectAttachment(t.id)">ตรวจไฟล์แนบ {{ t.id }}</button>
      </div>

      <form v-if="adminFormOpen" data-admin-form @submit.prevent="saveRecord">
        <h2>{{ editingId ? 'แก้ไขรายการ' : 'เพิ่มรายการ' }}</h2>
        <label>ชื่อรายการ<input v-model="recordName" name="record-name" required maxlength="120"></label>
        <label v-if="!editingId">ราคาตัวอย่าง (บาท)<input v-model.number="recordPrice" type="number" min="1" max="100000"></label>
        <div><button type="submit">บันทึก</button><button type="button" @click="adminFormOpen = false">ยกเลิก</button></div>
      </form>
      <div class="v49-admin__table-wrap"><table><thead><tr><th>รหัส</th><th>รายการ</th><th>สถานะ</th><th>อัปเดต</th><th>Action</th></tr></thead><tbody>
        <tr v-for="row in rows" :key="row.id" :data-record="row.id"><td>{{ row.id }}</td><td>{{ row.name }}</td><td>{{ row.status }}</td><td>{{ row.updated }}</td><td><div class="v49-admin__actions">
          <button type="button" data-action="edit-record" @click="openEdit(row)">แก้ไข</button>
          <button type="button" data-action="publish-record" @click="publish(row)">{{ row.status === 'เผยแพร่' ? 'พัก' : 'เผยแพร่' }}</button>
          <button type="button" data-action="delete-record" @click="remove(row)">ลบ</button>
        </div></td></tr>
      </tbody></table></div>
      <p v-if="screen.id === 77" class="v49-canonical__note">Provider และ Sync เป็นสถานะจำลองแบบ read-only ไม่มี secret หรือ network action</p>
      <p v-if="screen.id === 89 || screen.id === 90 || screen.id === 99" class="v49-canonical__note">ตัวเลขทางการเงินทั้งหมดเป็น fixture และไม่ใช่ยอดเงินจริง</p>
      <p v-if="notice" role="status">{{ notice }}</p>
    </section>

    <section v-else-if="screen.id === 64" class="v49-user-panel">
      <form @submit.prevent="submitSupport">
        <label>หัวข้อ<input v-model="supportSubject" name="subject" required></label>
        <label>รายละเอียด<textarea v-model="supportDetail" name="detail" required rows="5"></textarea></label>
        <label>ไฟล์แนบ<input type="file" accept="image/png,image/jpeg,application/pdf,text/plain" @change="chooseAttachment"></label>
        <p v-if="supportAttachment">{{ supportAttachment.name }} · พร้อมแนบ</p>
        <button type="submit">สร้างคำร้อง</button>
      </form>
      <p v-if="notice" role="status">{{ notice }}</p>
    </section>

    <section v-else-if="screen.id === 2" class="v49-user-panel">
      <h1>ผลการค้นหา</h1>
      <label>ค้นหาทุกหน้าและบริการ (ไม่แสดงเมนู Admin)<input v-model="search" type="search" placeholder="เกม บริการ หรือหน้าช่วยเหลือ"></label>
      <ul v-if="searchItems.length"><li v-for="item in searchItems" :key="item.id"><RouterLink :to="{ path: `/preview/v49/${marketScreenIds[item.market]}`, query: { item: item.id } }">{{ item.title }} · ฿{{ (item.priceMinor / 100).toFixed(2) }}</RouterLink></li></ul>
      <ul v-if="filteredScreens.length"><li v-for="item in filteredScreens" :key="item.id"><RouterLink :to="item.path">{{ item.id }} · {{ item.title }}</RouterLink></li></ul>
      <p v-if="!filteredScreens.length && !searchItems.length">{{ search.trim() ? 'ไม่พบรายการที่ตรงกับคำค้นหา' : 'กรอกคำค้นหาเพื่อดูผลลัพธ์' }}</p>
    </section>

    <V49CustomerPortal v-else :screen="screen" />
  </section>
  </PreviewShell>
  <main v-else class="v49-canonical v49-canonical--missing">
    <p role="alert">ไม่พบหน้าจอ Canonical ที่ขอ</p><RouterLink to="/preview/v49">กลับรายการ 110 หน้า</RouterLink>
  </main>
</template>

<style scoped>
.v49-canonical { min-block-size:100vh; padding:clamp(.75rem,2vw,1.5rem); }.v49-canonical__rail { position:sticky; z-index:5; inset-block-start:0; display:flex; align-items:center; flex-wrap:wrap; gap:.65rem; padding:.6rem; border:1px solid var(--v49-line); border-radius:9px; background:color-mix(in srgb,var(--v49-surface),transparent 4%); }.v49-canonical__rail span { margin-inline:auto; }.v49-canonical__rail a { color:var(--v49-primary); }.v49-canonical__rail button { padding:.45rem .7rem; border:1px solid var(--v49-line); border-radius:8px; color:var(--v49-text); background:var(--v49-surface); }.v49-canonical__heading { margin-block:1rem; padding:1rem; border-radius:13px; color:#fff; background:linear-gradient(120deg,#12345b,#205b9c); }.v49-canonical__heading :is(p,h1) { margin-block:.25rem; }.v49-canonical__heading a { display:inline-flex; align-items:center; min-block-size:2.75rem; margin-block-start:.6rem; padding:.5rem .75rem; border:1px solid #ffffff66; border-radius:8px; color:#fff; background:#ffffff14; font-weight:800; text-decoration:none; }.v49-admin,.v49-canonical--diagnostics .v49-user-panel { display:grid; gap:1rem; }.v49-admin__kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(11rem,1fr)); gap:.75rem; }.v49-admin__kpis article { display:grid; gap:.25rem; padding:1rem; border:1px solid var(--v49-line); border-radius:10px; background:var(--v49-surface); }.v49-admin__kpis span { font-size:1.4rem; font-weight:800; color:var(--v49-primary); }.v49-admin__toolbar,.v49-admin form,.v49-admin__upload,.v49-canonical--diagnostics .v49-user-panel,.v49-canonical--diagnostics .v49-user-panel form { padding:1rem; border:1px solid var(--v49-line); border-radius:10px; background:var(--v49-surface); }.v49-admin__toolbar { display:flex; flex-wrap:wrap; align-items:end; gap:.6rem; }.v49-admin label,.v49-canonical--diagnostics .v49-user-panel label,.v49-admin form { display:grid; gap:.35rem; }.v49-admin :is(input,select,button),.v49-canonical--diagnostics .v49-user-panel :is(input,select,textarea,button) { min-block-size:2.75rem; padding:.55rem .7rem; border:1px solid var(--v49-control-line); border-radius:8px; font:inherit; }.v49-admin button,.v49-canonical--diagnostics .v49-user-panel button { color:#fff; background:#205b9c; font-weight:800; }.v49-admin__table-wrap { overflow-x:auto; border:1px solid var(--v49-line); border-radius:10px; background:var(--v49-surface); }.v49-admin table { inline-size:100%; min-inline-size:46rem; border-collapse:collapse; }.v49-admin :is(th,td) { padding:.7rem; border-block-end:1px solid var(--v49-line); text-align:start; }.v49-admin__actions { display:flex; gap:.35rem; }.v49-admin__actions button:last-child { color:var(--v49-danger-text, #8b1f1f); background:var(--v49-danger-bg, var(--v49-surface)); border-color:var(--v49-danger-line, #e8b5b5); }.v49-canonical--diagnostics .v49-user-panel form { max-inline-size:44rem; }.v49-canonical__note { color:var(--v49-sub); }.v49-canonical--missing { display:grid; place-content:center; gap:1rem; text-align:center; }
.v49-canonical:not(.v49-canonical--diagnostics) { min-block-size:0; padding:0; }
@media (max-width:640px) { .v49-canonical__rail { position:static; }.v49-canonical__rail a { font-size:.85rem; }.v49-canonical__rail span { order:-1; inline-size:100%; text-align:center; }.v49-admin__toolbar { display:grid; }.v49-admin__actions { flex-wrap:wrap; } }
</style>
