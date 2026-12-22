<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api, money } from '../../../adapters/http/api'
import { productCategories } from '../../../services/market'
import type { Article, Product } from '../../../services/market'
import { useSession } from '../../../stores/session'
import ShopFinance from '../components/ShopFinance.vue'
import ProviderCatalog from '../components/ProviderCatalog.vue'
import SeoCenter from '../components/SeoCenter.vue'
import InventoryManager from '../components/InventoryManager.vue'
import AssetManager from '../components/AssetManager.vue'
import GameContentCenter from '../../activities/components/GameContentCenter.vue'
import GameContentDetails from '../../activities/components/GameContentDetails.vue'
import SupportDesk from '../../support/components/SupportDesk.vue'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import SocialCatalogAdmin from '../components/SocialCatalogAdmin.vue'

interface StaffProduct extends Product { cost: number; state: 'draft' | 'published' | 'archived'; resale_record: string }
interface StaffArticle extends Article { state: 'draft' | 'published' | 'scheduled' | 'archived' }
const session = useSession()
const route = useRoute()
const providerPermission = computed(() => session.account?.permissions.includes('provider'))
const catalogPermission = computed(() => session.account?.permissions.includes('catalog'))
const publishPermission = computed(() => session.account?.permissions.includes('publish'))
const socialReviewPermission = computed(() => !!catalogPermission.value || !!publishPermission.value)
const allowedTabs = {
  providers: ['provider', 'catalog'], products: ['catalog'], assets: ['catalog'],
  content: ['support'], seo: ['support'], support: ['support'], finance: ['finance'],
  'social-review': ['catalog', 'publish'],
}
const tabs = computed(() => Object.keys(allowedTabs).filter(tab => allowedTabs[tab as keyof typeof allowedTabs]
  .some(permission => session.account?.permissions.includes(permission))))
const requestedTab = String(route.query.tab ?? '')
const adminTab = ref(tabs.value.includes(requestedTab) ? requestedTab : tabs.value[0] ?? '')
const fixture = ref(false)
const products = ref<StaffProduct[]>([])
const articles = ref<StaffArticle[]>([])
const selected = ref<number>()
const codes = ref('')
const status = ref('')
const error = ref('')
const busy = ref(false)
const provider = ref<{ read_enabled: boolean; key_configured: boolean; live_dispatch: boolean; sync_interval: number; counts: { source: string; games: number; packages: number }[]; balance: { balance: string; currency: string; checked: string }[]; sync: { id: number; action: string; outcome: string; created: string }[] }>()
async function providerRead(action: 'sync' | 'balance') {
  await save(() => api(action === 'sync' ? 'market/staff/provider-sync' : 'admin/game-provider', {
    body: { action }, csrf: session.account?.csrf,
  }), action === 'sync' ? 'ส่งงาน Sync แล้ว กดรีเฟรชเพื่อตรวจผล' : 'อ่าน Balance แล้ว')
}
const preview = ref(false)
const contentPermission = computed(() => session.account?.permissions.includes('support'))
const initialProduct = {
  sku: '', name: '', game: '', category: 'redeem' as Product['category'], description: '', platform: '',
  region: '', warranty: '', resale_record: '', price: 100, cost: 0, state: 'draft' as StaffProduct['state'], featured: false,
  publication_verified: false, markup_bps: null as number | null,
}
const product = reactive({ ...initialProduct })
const markupMode = ref(false)
const markup = ref(0)
const initialArticle = {
  slug: '', title: '', summary: '', body: '', category: 'news', game: '', region: '',
  source_url: '', verified: false, publication_verified: false, starts_at: '', ends_at: '', publish_at: '', state: 'draft' as StaffArticle['state'],
}
const article = reactive({ ...initialArticle })
const categories = { news: 'ข่าวเกม', announcements: 'ประกาศ', patch: 'แพตช์', skin: 'สกิน', event: 'กิจกรรม',
  product: 'สินค้าใหม่', promotion: 'โปรโมชั่น', maintenance: 'ปิดปรับปรุง', guide: 'คู่มือ', help: 'ช่วยเหลือ' }

async function load() {
  if (providerPermission.value) provider.value = await api('admin/game-provider')
  if (catalogPermission.value) products.value = (await api<{ products: StaffProduct[] }>('shop/staff/products')).products
  if (contentPermission.value) {
    articles.value = (await api<{ articles: StaffArticle[] }>('market/staff/articles')).articles
  }
}
onMounted(async () => {
  try {
    await load()
    fixture.value = document.documentElement.dataset.fixtures === 'true' && session.account?.permissions.includes('roles') === true
    const record = String(route.query.record ?? '')
    if (adminTab.value === 'products' && /^\d+$/.test(record)) {
      const item = products.value.find(row => row.id === Number(record)) ??
        (await api<{ products: StaffProduct[] }>('shop/staff/products?product_id=' + record)).products[0]
      if (item) editProduct(item)
    }
    if (adminTab.value === 'content' && record) {
      const item = articles.value.find(row => row.slug === record) ??
        (await api<{ articles: StaffArticle[] }>('market/staff/articles?slug=' + encodeURIComponent(record))).articles[0]
      if (item) editArticle(item)
    }
  } catch (failure) { error.value = (failure as Error).message }
})

async function save(action: () => Promise<unknown>, done: string) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  status.value = ''
  try { await action(); status.value = done; await load() }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}

function editProduct(item: StaffProduct) {
  product.publication_verified = false
  markupMode.value = false
  markup.value = 0
  const { sku, name, game, category, description, platform, region, warranty, resale_record, price, cost, state, featured } = item
  Object.assign(product, { sku, name, game, category, description, platform, region, warranty, resale_record, price, cost, state, featured })
  if (!fixture.value && state === 'published') product.state = 'draft'
  selected.value = item.id
}
function localTime(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function editArticle(item: StaffArticle) {
  article.publication_verified = false
  const { slug, title, summary, body, category, game, region, source_url, verified, starts_at, ends_at, publish_at, state } = item
  Object.assign(article, { slug, title, summary, body, category, game, region, source_url: source_url ?? '',
    verified, starts_at: localTime(starts_at), ends_at: localTime(ends_at), publish_at: localTime(publish_at), state })
  if (!fixture.value && ['published','scheduled'].includes(state)) article.state = 'draft'
}
function saveProduct() {
  return save(async () => {
    const result = await api<{ id: number }>('shop/staff/products', {
      body: { ...product, markup_bps: markupMode.value ? Math.round(markup.value * 100) : null }, csrf: session.account?.csrf,
    })
    selected.value = result.id
  }, 'บันทึกสินค้าแล้ว')
}
function addStock() {
  if (!selected.value) return
  const id = selected.value
  return save(async () => {
    await api('shop/staff/products/' + id + '/stock', {
      body: { codes: codes.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean) }, csrf: session.account?.csrf,
    })
    codes.value = ''
  }, 'เพิ่มสต็อกแล้ว')
}
function saveArticle() {
  const iso = (value: string) => value ? new Date(value).toISOString() : null
  return save(() => api('market/staff/articles', { body: { ...article, source_url: article.source_url || null,
    starts_at: iso(article.starts_at), ends_at: iso(article.ends_at), publish_at: iso(article.publish_at),
  }, csrf: session.account?.csrf }), 'บันทึกเนื้อหาแล้ว')
}
</script>

<template>
  <div class="admin-market">
  <div class="catalog-heading"><p class="eyebrow">SOCIALONE BUSINESS WORKSPACE</p><h1>{{ $t('ui.manageStore') }}</h1><p>{{ $t('adminMarket.001') }}</p></div>
  <nav class="admin-tabs" :aria-label="$t('adminMarket.002')"><button v-if="contentPermission" :aria-pressed="adminTab === 'seo'" @click="adminTab = 'seo'">{{ $t('adminMarket.tabSeo') }}</button><button v-if="providerPermission || catalogPermission" :aria-pressed="adminTab === 'providers'" @click="adminTab = 'providers'">{{ $t('adminMarket.tabProviders') }}</button><button v-if="catalogPermission" :aria-pressed="adminTab === 'products'" @click="adminTab = 'products'">{{ $t('adminMarket.003') }}</button><button v-if="contentPermission" :aria-pressed="adminTab === 'content'" @click="adminTab = 'content'">{{ $t('adminMarket.004') }}</button><button v-if="catalogPermission" :aria-pressed="adminTab === 'assets'" @click="adminTab = 'assets'">{{ $t('adminMarket.tabAssets') }}</button><button v-if="session.account?.permissions.includes('finance')" :aria-pressed="adminTab === 'finance'" @click="adminTab = 'finance'">{{ $t('adminMarket.005') }}</button><button v-if="contentPermission" :aria-pressed="adminTab === 'support'" @click="adminTab = 'support'">{{ $t('adminMarket.tabSupport') }}</button><button v-if="socialReviewPermission" :aria-pressed="adminTab === 'social-review'" @click="adminTab = 'social-review'">{{ $t('adminCenter.review24Social') }}</button></nav>
  <div class="admin-status-rail"><span class="status-dot" aria-hidden="true"></span><span>LOCAL ADMIN WORKSPACE</span><span>{{ $t('adminMarket.006') }}</span></div>
  <SocialCatalogAdmin v-if="socialReviewPermission && adminTab === 'social-review'" :provider-access="false" :read-enabled="false" :service-id="String(route.query.record ?? '')" />
  <div v-if="providerPermission || catalogPermission" v-show="adminTab === 'providers'" data-admin-panel="providers" class="space-y-6"><ProviderCatalog :provider-access="!!providerPermission" :catalog-access="!!catalogPermission" /></div>
  <div v-if="session.account?.permissions.includes('finance')" v-show="adminTab === 'finance'" data-admin-panel="finance" class="space-y-6"><ShopFinance /></div>
  <SupportDesk v-if="contentPermission && adminTab === 'support'" staff-desk />
  <section v-show="adminTab === 'providers'" v-if="providerPermission && provider" class="surface space-y-4">
    <h2>24term · Live Read-Only</h2>
    <p>Key: {{ provider.key_configured ? $t('adminMarket.007') : $t('adminMarket.008') }} · {{ $t('adminMarket.009') }}: {{ provider.read_enabled ? $t('providerCatalog.005') : $t('common.close') }} · {{ $t('adminMarket.010') }} {{ provider.sync_interval }} {{ $t('adminMarket.011') }}</p>
    <p>{{ $t('adminMarket.012') }}</p>
    <p v-for="count in provider.counts" :key="count.source">{{ count.source }}: {{ count.games }} {{ $t('adminMarket.013') }} {{ count.packages }} {{ $t('ui.package') }}</p>
    <p v-for="balance in provider.balance" :key="balance.currency">{{ $t('providerCatalog.006') }}: {{ balance.balance }} {{ balance.currency }} · {{ balance.checked }}</p>
    <div class="button-row"><button :disabled="busy || !provider.read_enabled" @click="providerRead('sync')">{{ $t('adminMarket.014') }}</button><button :disabled="busy || !provider.read_enabled" @click="providerRead('balance')">{{ $t('adminMarket.015') }}</button><button :disabled="busy" @click="save(async () => {}, 'รีเฟรชแล้ว')">{{ $t('adminMarket.016') }}</button></div>
    <p v-for="run in provider.sync.slice(0, 5)" :key="run.id">{{ run.created }} · {{ run.action }} · {{ run.outcome }}</p>
  </section>
  <p v-if="!tabs.length" role="alert">{{ $t('adminMarket.017') }}</p>
  <p v-if="error" role="alert">{{ error }}</p><p v-if="status" role="status">{{ status }}</p>
  <section v-show="adminTab === 'products'" v-if="catalogPermission" class="surface space-y-4">
    <div class="section-heading"><h2>{{ $t('adminMarket.003') }}</h2><button type="button" @click="Object.assign(product, initialProduct); selected = undefined; markupMode = false; markup = 0">{{ $t('adminMarket.018') }}</button></div>
    <LocaleLink :to="{ path: '/admin', query: { section: 'products' } }">รายการสินค้าและส่งตรวจ</LocaleLink>
    <div class="button-row">
      <button v-for="item in products" :key="item.id" type="button" @click="editProduct(item)">{{ item.sku }} · {{ item.stock }} {{ $t('adminMarket.019') }} · {{ money(item.price) }}</button>
    </div>
    <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="saveProduct">
      <label>SKU<input v-model="product.sku" pattern="[A-Z0-9][A-Z0-9_-]{1,39}" required></label>
      <label>{{ $t('adminMarket.020') }}<input v-model="product.name" required maxlength="120"></label>
      <label>{{ $t('assetManager.006') }}<input v-model="product.game" required maxlength="120"></label>
      <label>{{ $t('ui.category') }}<select v-model="product.category"><option v-for="(label, key) in productCategories" :key="key" :value="key">{{ $t(label) }}</option></select></label>
      <label>{{ $t('ui.region') }}<input v-model="product.region" required maxlength="120"></label>
      <label>{{ $t('ui.platform') }}<input v-model="product.platform" required maxlength="120"></label>
      <label>{{ $t('adminMarket.021') }}<textarea v-model="product.description" required maxlength="2000"></textarea></label>
      <label>{{ $t('adminMarket.022') }}<textarea v-model="product.warranty" required maxlength="1000"></textarea></label>
      <label>{{ $t('adminMarket.023') }}<input v-model="product.resale_record" required maxlength="500"></label>
      <label class="inline-choice"><input v-model="markupMode" type="checkbox"> คำนวณราคาด้วย Markup</label>
      <label v-if="markupMode">Markup (%)<input v-model.number="markup" type="number" min="0" max="1000" step="0.01" required></label>
      <label v-else>{{ $t('adminMarket.024') }}<input v-model.number="product.price" type="number" min="1" max="10000000" required></label>
      <label>{{ $t('adminMarket.025') }}<input v-model.number="product.cost" type="number" min="0" max="10000000" required></label>
      <label>{{ $t('ui.status') }}<select v-model="product.state"><option value="draft">{{ $t('adminMarket.026') }}</option><option v-if="fixture" value="published">{{ $t('adminCenter.status.published') }}</option><option value="archived">{{ $t('adminMarket.027') }}</option></select></label>
      <label class="inline-choice"><input v-model="product.featured" type="checkbox"> {{ $t('adminMarket.028') }}</label>
      <label class="inline-choice"><input v-model="product.publication_verified" type="checkbox"> {{ $t('adminMarket.029') }}</label>
      <button class="primary" type="submit" :disabled="busy">{{ $t('adminMarket.030') }}</button>
    </form>
    <form v-if="selected" class="space-y-3" @submit.prevent="addStock">
      <label>{{ $t('adminMarket.031') }} #{{ selected }} {{ $t('adminMarket.032') }}<textarea v-model="codes" rows="4" required maxlength="8100" autocomplete="off"></textarea></label>
      <button type="submit" :disabled="busy">{{ $t('adminMarket.033') }}</button>
    </form>
  </section>
  <section v-show="adminTab === 'content'" v-if="contentPermission" class="surface space-y-4">
    <div class="section-heading"><h2>{{ $t('adminMarket.034') }}</h2><button type="button" @click="Object.assign(article, initialArticle)">{{ $t('adminMarket.035') }}</button></div>
    <LocaleLink :to="{ path: '/admin', query: { section: 'content' } }">รายการเนื้อหาและส่งตรวจ</LocaleLink>
    <div class="button-row"><button v-for="item in articles" :key="item.slug" type="button" @click="editArticle(item)">{{ item.title }} · {{ item.state }}</button></div>
    <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="saveArticle">
      <label>Slug<input v-model="article.slug" pattern="[a-z0-9][a-z0-9-]{1,79}" required></label>
      <label>{{ $t('adminMarket.036') }}<input v-model="article.title" maxlength="160" required></label>
      <label>{{ $t('ui.category') }}<select v-model="article.category"><option v-for="(label, key) in categories" :key="key" :value="key">{{ label }}</option></select></label>
      <label>{{ $t('assetManager.006') }}<input v-model="article.game" maxlength="120" :required="['skin','event'].includes(article.category)"></label>
      <label>{{ $t('ui.region') }}<input v-model="article.region" maxlength="80"></label>
      <label>{{ $t('adminMarket.037') }}<input v-model="article.source_url" type="url" :required="article.verified"></label>
      <label>{{ $t('adminMarket.038') }}<textarea v-model="article.summary" maxlength="500" required></textarea></label>
      <label>{{ $t('adminMarket.039') }}<textarea v-model="article.body" rows="5" maxlength="12000" required></textarea></label>
      <label>{{ $t('adminMarket.040') }}<input v-model="article.starts_at" type="datetime-local"></label>
      <label>{{ $t('adminMarket.041') }}<input v-model="article.ends_at" type="datetime-local"></label>
      <label>{{ $t('ui.status') }}<select v-model="article.state"><option value="draft">{{ $t('adminMarket.026') }}</option><option v-if="fixture" value="scheduled">{{ $t('adminMarket.042') }}</option><option v-if="fixture" value="published">{{ $t('adminMarket.043') }}</option><option value="archived">{{ $t('adminMarket.027') }}</option></select></label>
      <label v-if="article.state === 'scheduled'">{{ $t('adminMarket.044') }}<input v-model="article.publish_at" type="datetime-local" required></label>
      <label class="inline-choice"><input v-model="article.publication_verified" type="checkbox"> {{ $t('adminMarket.045') }}</label>
      <label class="inline-choice"><input v-model="article.verified" type="checkbox"> {{ $t('adminMarket.046') }}</label>
      <div class="button-row"><button type="button" :aria-pressed="preview" @click="preview = !preview">{{ $t('adminMarket.047') }}</button><button class="primary" type="submit" :disabled="busy">{{ $t('adminMarket.048') }}</button></div>
    </form>
    <article v-if="preview" class="surface"><h2>{{ article.title }}</h2><p>{{ article.summary }}</p><p class="prose-text">{{ article.body }}</p></article>
  </section>
  <div v-if="contentPermission" v-show="adminTab === 'seo'" data-admin-panel="seo"><SeoCenter /></div>
  <InventoryManager v-if="catalogPermission && selected && adminTab === 'products'" :product-id="selected" />
  <AssetManager v-if="catalogPermission && adminTab === 'assets'" :asset-id="Number(route.query.record) || 0" />
  <GameContentCenter v-if="contentPermission && adminTab === 'content'" />
  <GameContentDetails v-if="contentPermission && adminTab === 'content'" :slug="article.slug" />
  </div>
</template>

<style scoped>
.admin-market { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-grid); min-inline-size: 0; }
.catalog-heading { inline-size: 100%; margin: 0; padding: var(--space-panel); }
.catalog-heading > p:last-child { max-width: 64ch; }
.admin-tabs { display: flex; flex-wrap: wrap; gap: .35rem; padding: .4rem; border: 1px solid var(--border); border-radius: var(--radius-card); background: var(--surface-raised); }
.admin-tabs button { flex: 0 1 auto; border-color: transparent; background: transparent; color: var(--secondary); }
.admin-tabs button[aria-pressed="true"] { border-color: color-mix(in srgb, var(--electric) 38%, transparent); background: var(--electric-glow); color: var(--electric-strong); font-weight: 800; }
.admin-status-rail { display: flex; align-items: center; flex-wrap: wrap; gap: .45rem; padding-inline: var(--space-panel); color: var(--secondary); font-size: .7rem; font-weight: 800; letter-spacing: .08em; }
.admin-status-rail > span:last-child { margin-inline-start: auto; text-align: end; letter-spacing: 0; font-weight: 650; }
.status-dot { width: .5rem; height: .5rem; flex: 0 0 auto; border-radius: 50%; background: var(--success); box-shadow: 0 0 0 .22rem color-mix(in srgb, var(--success) 16%, transparent); }
:is(section.surface, article.surface) { min-inline-size: 0; margin: 0; padding: var(--space-panel); }
section.surface h2 { color: var(--ink); }
section.surface form { align-items: start; }
.admin-market :deep(:is(form, fieldset, label, .surface, .section-heading, .button-row)) { min-inline-size: 0; }
.admin-market :deep(:is(input:not([type="checkbox"], [type="radio"]), select, textarea)) { min-inline-size: 0; max-inline-size: 100%; }
section.surface :is(input:not([type="checkbox"]), select, textarea) { inline-size: 100%; }
section.surface textarea { min-block-size: 4.75rem; resize: vertical; }
.admin-market :deep(:is(button, summary, .inline-choice)) { max-inline-size: 100%; overflow-wrap: anywhere; }
.admin-market :deep(summary) { align-content: center; }
.admin-market :deep(:is(.table-scroll, .inventory-table)) { min-inline-size: 0; max-inline-size: 100%; overflow: auto; }
section.surface > .button-row { align-items: center; }
section.surface > .button-row button, section.surface form button[type="submit"] { background: var(--electric-strong); border-color: var(--electric-strong); color: #fff; }
:is(p[role="alert"], p[role="status"]) { margin: 0; padding-inline: var(--space-panel); }
@media (min-width: 881px) and (min-height: 560px) {
  .admin-tabs { position: sticky; inset-block-start: 0; z-index: 5; }
}
@media (max-width: 880px), (any-pointer: coarse) {
  .admin-market :deep(:is(button, summary, input:not([type="checkbox"], [type="radio"]), select, textarea, .inline-choice)) {
    min-block-size: max(44px, var(--control-min-size));
  }
  .admin-market :deep(:is(button, summary)) { min-inline-size: min(44px, 100%); }
}
@media (max-width: 560px) {
  .admin-tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 7rem), 1fr)); }
  .admin-status-rail > span:last-child { flex-basis: 100%; margin-inline-start: .95rem; text-align: start; }
}
</style>

