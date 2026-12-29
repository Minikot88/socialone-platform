<script setup lang="ts">
import { adminLinks } from '~/utils/admin-links'

const route = useRoute()
const query = ref('')
const mobileOpen = ref(false)
let navigationTrigger: HTMLButtonElement | null = null
async function toggleNavigation(event: MouseEvent) {
  navigationTrigger = event.currentTarget as HTMLButtonElement
  mobileOpen.value = !mobileOpen.value
  if (mobileOpen.value) {
    await nextTick()
    document.getElementById('workspace-menu-search')?.focus()
  }
}
async function dismissNavigation(event: KeyboardEvent) {
  if (!mobileOpen.value) return
  event.preventDefault()
  event.stopPropagation()
  mobileOpen.value = false
  await nextTick()
  if (navigationTrigger?.isConnected && navigationTrigger.getClientRects().length) navigationTrigger.focus()
}
const searchOpen = ref(false)
const accountOpen = ref(false)
const colorMode = useColorMode()
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const current = computed(() => route.path.replace(/^\/en(?=\/|$)/u, '').split('/').filter(Boolean).at(1) || 'dashboard')
const groups = [
  { title: 'ภาพรวม', icon: 'grid', keys: ['dashboard'] },
  { title: 'จัดการหน้าร้าน', icon: 'home', keys: ['catalog'] },
  { title: 'การขายและลูกค้า', icon: 'orders', keys: ['orders', 'users', 'roles', 'permissions', 'support'] },
  { title: 'แค็ตตาล็อกและราคา', icon: 'game', keys: ['games', 'packages', 'social', 'service-approval', 'classifieds', 'gear', 'memberships', 'mobile', 'prepaid', 'pricing'] },
  { title: 'ผู้ให้บริการและพันธมิตร', icon: 'layers', keys: ['providers', 'provider-products', 'provider-sync', 'provider-mappings', 'provider-balances', 'partners', 'affiliate-report', 'product-feed', 'listing-reports'] },
  { title: 'การเงินและสิทธิพิเศษ', icon: 'wallet', keys: ['financial-overview', 'wallets', 'payments', 'ledger', 'refunds', 'reconciliation', 'loyalty', 'reports'] },
  { title: 'เนื้อหาและการตั้งค่า', icon: 'settings', keys: ['promotions', 'cms-activities', 'media', 'seo', 'notifications', 'notification-templates', 'reviews', 'review-reports', 'audit', 'health', 'settings', 'feature-flags'] },
] as const
const labels: Record<string, string> = {
  dashboard: 'Dashboard', orders: 'จัดการคำสั่งซื้อ', users: 'จัดการลูกค้า', roles: 'จัดการบทบาทและสิทธิ์',
  permissions: 'จัดการสิทธิ์', games: 'จัดการเกม', packages: 'จัดการแพ็กเกจเกม', social: 'จัดการแค็ตตาล็อก Social',
  'service-approval': 'ตรวจสอบและเผยแพร่บริการ', classifieds: 'จัดการประกาศไอดีเกม', gear: 'จัดการอุปกรณ์เกมมิ่ง',
  memberships: 'จัดการสมาชิกดิจิทัล', mobile: 'จัดการเติมเงินมือถือ', prepaid: 'จัดการบัตรเติมเงิน',
  providers: 'จัดการ Provider API', 'provider-sync': 'ประวัติการ Sync', partners: 'จัดการพันธมิตรและร้านค้า',
  'product-feed': 'จัดการ Product Feed และลิงก์', pricing: 'ตั้งราคาขายและ Markup',
  'financial-overview': 'ภาพรวมการเงินและ Wallet', ledger: 'จัดการบัญชี Ledger', refunds: 'จัดการคืนเครดิต',
  promotions: 'จัดการกิจกรรมและคูปอง', loyalty: 'จัดการสมาชิก VIP และคะแนนสะสม', 'cms-activities': 'จัดการเนื้อหา CMS',
  media: 'คลังภาพและสื่อ', seo: 'จัดการภาษาและ SEO', notifications: 'จัดการการแจ้งเตือน',
  support: 'จัดการคำร้องลูกค้า', reports: 'รายงานและ Business Analytics', audit: 'ประวัติ Audit Log',
  health: 'สถานะระบบ', settings: 'การตั้งค่าระบบ',
}
const paths: Record<string, string> = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  home: 'm3 10 9-7 9 7v11H5V10',
  orders: 'M6 4h12v18H6z M9 4V2h6v2 M9 10h6 M9 14h6 M9 18h4',
  game: 'M7 7h10c3 0 4 3 5 9 0 4-3 4-6 0H8c-3 4-6 4-6 0 1-6 2-9 5-9z M7 10v5 M4.5 12.5h5 M16 11h1 M18 14h1',
  layers: 'm12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  wallet: 'M3 5h17v15H3z M20 10h-6v6h6 M16 13h1',
  settings: 'M3 5h18v14H3z M7 9h3v6H7z M13 9h5 M13 13h5',
  search: 'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M15 15l6 6',
  moon: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z',
  shield: 'm12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z M8 12l3 3 5-6',
  menu: 'M3 6h18 M3 12h18 M3 18h18',
}
function label(key: string) { return labels[key] || adminLinks.find(([id]) => id === key)?.[1] || key }
const filtered = computed(() => groups.map(group => ({
  ...group, keys: group.keys.filter(key => !query.value.trim() || label(key).toLowerCase().includes(query.value.trim().toLowerCase())),
})).filter(group => group.keys.length))
const openGroups = ref<string[]>(['ภาพรวม'])
watch(() => route.fullPath, async () => {
  const key = current.value
  const focusContent = mobileOpen.value
  mobileOpen.value = false
  accountOpen.value = false
  searchOpen.value = false
  const group = groups.find(item => (item.keys as readonly string[]).includes(key))
  if (group && !openGroups.value.includes(group.title)) openGroups.value.push(group.title)
  if (focusContent) {
    await nextTick()
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }
}, { immediate: true })
onBeforeUnmount(() => {
  if (mobileOpen.value && import.meta.client) {
    void nextTick(() => document.getElementById('main-content')?.focus({ preventScroll: true }))
  }
})
async function selectMenu(key: string) {
  if (route.path === '/admin/' + key && mobileOpen.value) {
    mobileOpen.value = false
    await nextTick()
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }
}
function toggleGroup(title: string) {
  openGroups.value = openGroups.value.includes(title) ? openGroups.value.filter(item => item !== title) : [...openGroups.value, title]
}
async function searchMenus() {
  mobileOpen.value = true
  searchOpen.value = false
  await nextTick()
  document.getElementById('workspace-menu-search')?.focus()
}
function toggleTheme() {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark'
}
</script>

<template>
  <div class="admin-workspace">
    <header class="workspace-topbar" @keydown.esc="accountOpen = false; searchOpen = false">
      <NuxtLink class="workspace-logo" to="/" aria-label="SocialOne หน้าแรก"><img src="/v49/socialone-logo-dark.png" alt="SocialOne"></NuxtLink>
      <button type="button" class="workspace-nav-toggle" aria-label="เปิดเมนูจัดการระบบ" aria-controls="workspace-sidebar" :aria-expanded="mobileOpen" :disabled="!mounted" @click="toggleNavigation">จัดการ</button>
      <span class="workspace-manager">ศูนย์จัดการ</span>
      <form class="workspace-global-search" :class="{ 'workspace-search-open': searchOpen }" @submit.prevent="searchMenus">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="paths.search" /></svg>
        <input v-model="query" type="search" aria-label="ค้นหาทั่วระบบ" placeholder="ค้นหาทั่วระบบ">
        <button type="submit">ค้นหา</button>
      </form>
      <div class="workspace-top-actions">
        <button class="workspace-search-toggle" type="button" aria-label="ค้นหา" :aria-expanded="searchOpen" @click="searchOpen = !searchOpen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="paths.search" /></svg></button>
        <button type="button" aria-label="เปลี่ยนธีม" :aria-pressed="mounted && colorMode.value === 'dark'" :disabled="!mounted" @click="toggleTheme"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="paths.moon" /></svg></button>
        <button type="button" aria-label="เมนูผู้ดูแล" :aria-expanded="accountOpen" @click="accountOpen = !accountOpen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="paths.shield" /></svg><span>ผู้ดูแล</span></button>
      </div>
      <nav v-if="accountOpen" class="workspace-account-menu" aria-label="บัญชีผู้ดูแล">
        <NuxtLink to="/account" @click="accountOpen = false">บัญชีของฉัน</NuxtLink>
        <NuxtLink to="/admin/dashboard" @click="accountOpen = false">ภาพรวมผู้ดูแล</NuxtLink>
        <NuxtLink to="/" @click="accountOpen = false">กลับหน้าร้าน</NuxtLink>
      </nav>
    </header>
    <aside id="workspace-sidebar" class="workspace-sidebar" :class="{ 'workspace-sidebar-open': mobileOpen }" @keydown.esc="dismissNavigation">
      <div class="workspace-brand"><span class="workspace-brand-mark" aria-hidden="true"><img src="/v49/socialone-logo-dark.png" alt=""></span><div><strong>แผงควบคุม</strong><small>SocialOne Admin</small></div></div>
      <label class="workspace-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="paths.search" /></svg><input id="workspace-menu-search" v-model="query" type="search" placeholder="ค้นหาเมนูจัดการ" aria-label="ค้นหาเมนูจัดการ"></label>
      <nav aria-label="เมนูผู้ดูแล">
        <section v-for="group in filtered" :key="group.title" class="workspace-group">
          <button type="button" :aria-expanded="!!query || openGroups.includes(group.title)" @click="toggleGroup(group.title)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[group.icon]" /></svg>
            <span>{{ group.title }}</span><svg class="chevron" :class="{ expanded: query || openGroups.includes(group.title) }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          <div v-if="query || openGroups.includes(group.title)" class="workspace-links">
            <NuxtLink v-for="key in group.keys" :key="key" :to="'/admin/' + key" :aria-current="current === key ? 'page' : undefined" @click="selectMenu(key); query = ''; searchOpen = false">{{ label(key) }}</NuxtLink>
          </div>
        </section>
        <p v-if="!filtered.length" class="workspace-empty">ไม่พบเมนู</p>
      </nav>
      <div class="workspace-footer">
        <NuxtLink to="/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths.home" /></svg>จัดการหน้าแรก</NuxtLink>
        <NuxtLink to="/">ออกจากโหมดผู้ดูแล</NuxtLink>
      </div>
    </aside>
    <div class="workspace-content">
      <div class="workspace-breadcrumb"><NuxtLink to="/admin/dashboard">Admin Center</NuxtLink> / {{ current === 'dashboard' ? 'Admin Dashboard' : label(current) }}</div>
      <slot />
    </div>
    <footer class="workspace-base">
      <div>
        <NuxtLink to="/admin/dashboard" aria-label="SocialOne Admin"><img src="/v49/socialone-logo-dark.png" alt="SocialOne"></NuxtLink>
        <NuxtLink to="/">ออกจากโหมดผู้ดูแล</NuxtLink>
      </div>
    </footer>
    <nav class="workspace-bottom" aria-label="เมนูผู้ดูแลสำหรับมือถือ">
      <NuxtLink v-for="[key, title, icon] in [['dashboard','ภาพรวม','grid'],['orders','คำสั่งซื้อ','orders'],['catalog','สินค้า','home'],['pricing','ราคา','wallet']]" :key="key" :to="'/admin/' + key" :aria-current="current === key ? 'page' : undefined">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="paths[icon]" /></svg>{{ title }}
      </NuxtLink>
      <button type="button" aria-controls="workspace-sidebar" :aria-expanded="mobileOpen" :disabled="!mounted" @click="toggleNavigation">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path :d="paths.settings" /></svg>ตั้งค่า
      </button>
    </nav>
  </div>
</template>

<style scoped>
.admin-workspace { display: grid; grid-template-columns: 248px minmax(0, 1fr); grid-template-rows: 59px 1fr auto; min-height: 100dvh; }
.workspace-topbar { grid-column: 1 / -1; position: sticky; top: 0; z-index: 45; height: 59px; display: flex; align-items: center; gap: 16px; padding: 0 24px; color: #edf3f9; background: var(--shell-header) var(--navy); border-bottom: var(--shell-header-border); box-shadow: var(--shell-header-shadow); }
.workspace-logo img { width: 172px; max-height: 38px; object-fit: contain; }
.workspace-manager { border-left: 1px solid #577089; padding-left: 14px; font-size: 14px; }
.workspace-global-search { display: flex; align-items: center; gap: 10px; margin-left: clamp(8px, 12vw, 170px); width: min(450px, 35vw); height: 42px; padding: 3px 5px 3px 14px; border: 1px solid #46627a; border-radius: 8px; background: #213c54; }
.workspace-global-search svg, .workspace-top-actions svg { width: 20px; height: 20px; flex: none; }
.workspace-global-search input { min-width: 0; width: 100%; border: 0; background: transparent; color: #f0f6ff; font-size: .91rem; border-radius: 9px; }
.workspace-global-search input::placeholder { color: #c3d1df; }
.workspace-global-search button { padding: 7px 13px; border: 1px solid #4785c1; border-radius: 7px; color: white; background: var(--primary); font-weight: 700; }
.workspace-top-actions { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.workspace-top-actions button { display: flex; align-items: center; gap: 8px; padding: 8px; border: 0; border-radius: 7px; color: inherit; background: transparent; cursor: pointer; }
.workspace-search-toggle { display: none !important; }
.workspace-account-menu { position: absolute; right: 16px; top: 54px; display: grid; gap: 4px; min-width: 180px; padding: 8px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); color: var(--text); box-shadow: var(--shadow); }
.workspace-account-menu a { padding: 8px; border-radius: 6px; }
.workspace-account-menu a:hover { background: var(--surface-soft); }
.workspace-sidebar { background: var(--surface); border-right: 1px solid var(--shell-line); padding: 13px 11px; min-width: 0; }
.workspace-brand { display: flex; align-items: center; gap: 10px; margin: 0 7px 10px; padding: 4px 5px 13px; border-bottom: 1px solid var(--border); }
.workspace-brand-mark { display: flex; align-items: center; flex: none; width: 36px; height: 36px; padding-left: 4px; overflow: hidden; border-radius: 8px; background: var(--navy); }
.workspace-brand-mark img { display: block; flex: none; width: auto; max-width: none; height: 20px; }
.workspace-brand strong, .workspace-brand small { display: block; }
.workspace-brand small { margin-top: 3px; color: var(--muted); font-size: 12px; }
.workspace-search { display: flex; align-items: center; gap: 8px; height: 37px; border: 1px solid var(--border); border-radius: 8px; background: var(--page); padding: 0 10px; color: var(--muted); }
.workspace-search svg { width: 17px; height: 17px; flex: none; }
.workspace-search input { min-width: 0; width: 100%; border: 0; background: transparent; color: var(--text); font-size: 14px; }
.workspace-group { margin-top: 12px; }
.workspace-search + nav { margin-top: 11px; }
.workspace-search + nav .workspace-group:first-child { margin-top: 4px; }
.workspace-group button { width: 100%; display: flex; align-items: center; gap: 9px; min-height: 44px; padding: 11px 7px; border: 0; background: transparent; color: var(--primary-text); font-size: 14.4px; font-weight: 700; text-align: left; cursor: pointer; }
.workspace-group svg { width: 17px; height: 17px; flex: none; }
.workspace-group .chevron { margin-left: auto; width: 12px; height: 12px; color: var(--muted); }
.workspace-group .chevron.expanded { transform: rotate(180deg); }
.workspace-links { display: grid; gap: 1px; padding-left: 10px; }
.workspace-links a, .workspace-footer a { display: block; padding: 7px 9px 7px 16px; color: var(--muted); font-size: 13.76px; border-radius: 7px; }
.workspace-links a[aria-current='page'] { position: relative; background: var(--surface-soft); color: var(--primary-text); font-weight: 700; }
.workspace-links a[aria-current='page']::before { content: ''; position: absolute; left: 0; top: 50%; width: 3px; height: 20px; border-radius: 3px; background: var(--primary); transform: translateY(-50%); }
.workspace-links a:hover, .workspace-footer a:hover { background: var(--surface-soft); }
.workspace-footer a:first-child { display: flex; align-items: center; gap: 9px; padding-left: 8px; }
.workspace-footer svg { width: 17px; height: 17px; flex: none; }
.workspace-footer { border-top: 1px solid var(--border); margin-top: 16px; padding-top: 8px; }
.workspace-empty { color: var(--muted); font-size: 13px; }
.workspace-content { min-width: 0; padding: 16px 28px 36px; }
.workspace-breadcrumb { margin: 0 0 12px; color: var(--muted); font-size: 14px; }
.workspace-breadcrumb a { color: var(--primary-text); font-weight: 700; }
.workspace-content :deep(.breadcrumb) { display: none; }
.workspace-content :deep(.admin-page > .eyebrow) { display: none; }
.workspace-content :deep(.admin-page:has(.admin-content)) { display: block; max-width: none; margin: 0; }
.workspace-content :deep(.admin-heading) { margin: 8px 0 16px; padding-bottom: 14px; border-bottom: 1px solid var(--border); }
.workspace-content :deep(.admin-heading h1) { margin: 0 0 3px; font-size: clamp(1.35rem, 2.05vw, 1.85rem); line-height: 1.38; font-weight: 800; letter-spacing: -.035em; }
.workspace-content :deep(.admin-content) { display: block; }
.workspace-content :deep(.breadcrumb) { margin: 0; }
.workspace-content :deep(.dashboard-banner) { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: clamp(16px, 2vw, 25px); color: #f4f9ff; border: 1px solid #35638b; border-radius: 12px; background: radial-gradient(ellipse at 85% 0, #397cc270, transparent 55%), linear-gradient(112deg, #102e51, #173c67); }
.workspace-content :deep(.dashboard-banner h2) { margin: 4px 0; font-size: clamp(1.35rem, 2.2vw, 2rem); font-weight: 800; line-height: 1.35; letter-spacing: -.024em; }
.workspace-content :deep(.dashboard-banner > div > p:first-child) { font-size: .78rem; color: #c5d7f1; font-weight: 650; }
.workspace-content :deep(.dashboard-banner p) { margin: 0; color: #d5e5f6; font-size: .91rem; }
.workspace-content :deep(.dashboard-banner a) { flex: none; padding: 9px 14px; border-radius: 8px; color: #174776; background: #f8fbff; border: 1px solid #e2ebf5; font-weight: 700; font-size: 14px; }
.workspace-content :deep(.dashboard-metrics) { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 16px 0; }
.workspace-content :deep(.dashboard-metrics article) { position: relative; min-width: 0; padding: 15px; min-height: 126px; border: 1px solid var(--border); border-radius: 10px; background: linear-gradient(145deg, var(--surface), var(--surface-soft) 130%); box-shadow: 0 2px 8px #16365406; }
.workspace-content :deep(.dashboard-metrics h3) { margin: 0; color: var(--muted); font-size: 14px; }
.workspace-content :deep(.dashboard-metrics strong) { display: block; margin-top: 9px; font-size: 27px; overflow-wrap: anywhere; }

.workspace-content :deep(.dashboard-metrics .metric-icon) { position: absolute; top: 14px; right: 14px; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 8px; background: var(--surface-soft); color: var(--primary-text); }
.workspace-content :deep(.metric-icon svg), .workspace-content :deep(.dashboard-banner a svg) { width: 20px; height: 20px; }
.workspace-content :deep(.dashboard-metrics h3) { padding-right: 36px; font-weight: 700; }
.workspace-content :deep(.dashboard-metrics small) { display: block; margin-top: 4px; color: var(--muted); font-size: 12px; }
.workspace-content :deep(.dashboard-banner a) { display: inline-flex; align-items: center; gap: 8px; }
.workspace-content :deep(.dashboard-panels) { display: grid; grid-template-columns: 1.35fr 1fr; gap: 16px; margin: 16px 0; }
.workspace-content :deep(.dashboard-panel) { min-width: 0; box-shadow: 0 2px 8px #16365406; padding: 15px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.workspace-content :deep(.dashboard-panel-heading) { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 14px; }
.workspace-content :deep(.dashboard-panel h3), .workspace-content :deep(.dashboard-panel p) { margin: 0; }
.workspace-content :deep(.dashboard-panel p) { color: var(--muted); font-size: 13px; }
.workspace-content :deep(.dashboard-panel a) { flex: none; padding: 7px 11px; border: 1px solid var(--border); border-radius: 7px; color: var(--text); font-weight: 700; font-size: 13px; }
.workspace-content :deep(.dashboard-status-row) { display: grid; grid-template-columns: minmax(80px, .8fr) minmax(70px, 1fr) 24px; gap: 12px; align-items: center; padding: 6px 0; font-size: 14px; }
.workspace-content :deep(.dashboard-status-track) { height: 9px; border-radius: 20px; background: var(--surface-soft); overflow: hidden; }
.workspace-content :deep(.dashboard-status-track i) { display: block; height: 100%; border-radius: inherit; background: var(--primary); }
.workspace-content :deep(.dashboard-provider-row) { display: flex; justify-content: space-between; gap: 8px; padding: 9px 0; border-bottom: 1px solid var(--border); font-size: 14px; }
.workspace-content :deep(.dashboard-provider-row:last-child) { border: 0; }
.workspace-content :deep(.dashboard-provider-row span) { color: var(--muted); font-size: 12px; }
.workspace-base { grid-column: 1 / -1; color: #c8d5e7; background: var(--shell-footer); border-top: var(--shell-footer-border); }
.workspace-base > div { max-width: 1800px; margin: auto; min-height: 49px; padding: 10px clamp(14px, 2vw, 30px); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.workspace-base img { width: 128px; }
.workspace-base a:last-child { color: #c6e1ff; padding: 4px 7px; font-size: 14px; }
.workspace-nav-toggle, .workspace-bottom { display: none; }
@media (min-width: 961px) {
  .workspace-sidebar { position: sticky; top: 60px; align-self: start; block-size: calc(100dvh - 60px); overflow-y: auto; scrollbar-width: none; }
}
@media (max-width: 960px) {
  .admin-workspace { display: block; padding-bottom: 68px; }
  .workspace-topbar { padding: 0 12px; gap: 8px; }
  .workspace-logo img { width: 125px; }
  .workspace-manager, .workspace-global-search, .workspace-top-actions span { display: none; }
  .workspace-search-toggle { display: flex !important; }
  .workspace-global-search.workspace-search-open { display: flex; position: absolute; top: 52px; left: 8px; width: calc(100% - 16px); margin: 0; background: var(--navy); }
  .workspace-sidebar { display: none; }
  .workspace-sidebar-open { display: block; position: fixed; z-index: 40; inset: 60px 8px auto; max-height: 70dvh; overflow: auto; border: 1px solid var(--border); border-radius: 10px; box-shadow: var(--shadow); }
  .workspace-content { padding: 14px 16px 24px; }
  .workspace-content :deep(.dashboard-metrics) { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .workspace-content :deep(.dashboard-banner) { padding: 16px; flex-wrap: wrap; }
  .workspace-content :deep(.dashboard-panels) { grid-template-columns: 1fr; gap: 8px; }
  .workspace-bottom { position: fixed; z-index: 35; inset: auto 0 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); background: var(--surface); border-top: 1px solid var(--shell-line); padding: 5px; }
  .workspace-bottom a, .workspace-bottom button { display: grid; place-items: center; min-height: 44px; border: 0; border-radius: 7px; background: transparent; color: var(--muted); font-size: 12px; }
  .workspace-bottom svg { width: 19px; height: 19px; }
  .workspace-bottom a[aria-current='page'] { background: var(--surface-soft); color: var(--primary-text); font-weight: 700; }
}
@media (min-width: 801px) and (max-width: 960px) {
  .admin-workspace { padding-bottom: 0; }
  .workspace-bottom { display: none; }
  .workspace-nav-toggle { display: block; padding: 0 9px; height: 42px; color: #d9eaff; border: 1px solid #7297ba52; background: #ffffff10; border-radius: 10px; }
}
@media (max-width: 640px) {
  .workspace-content :deep(.admin-heading h1) { line-height: 1.35; }
  .workspace-base img { width: 112px; }
  .workspace-base > div { flex-direction: column; justify-content: center; gap: 0; min-height: 78px; }
}
@media (max-width: 480px) { .workspace-content { padding-inline: 11px; } }
</style>
