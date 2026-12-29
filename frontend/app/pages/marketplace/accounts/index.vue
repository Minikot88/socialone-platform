<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
const formatMinorUnits = useCurrencyPrecision()
type Listing = {
  id: string;
  title: string;
  description: string;
  details?: {
    game?: { name?: string };
    rank?: string;
    level?: number;
    asking_price_minor?: string;
    currency_code?: string;
    features?: Record<string, unknown>;
  };
  contact_channels?: string[];
};
type Page = { data?: Listing[]; total: number };
type Category = { id: string; name: string };
type Market = { id: string; code: string };
const { $api } = useNuxtApp();
const { data: marketActivity } = await useAsyncData("classified-market-activity", async () => {
  try {
    const result = await $api.getJson<Market[] | { data?: Market[] }>("v1/catalog/markets");
    const markets = Array.isArray(result) ? result : result.data ?? [];
    const market = markets.find(item => item.code.toUpperCase() === "GAME_ACCOUNTS");
    if (!market) return null;
    const activities = await $api.getJson<{ total: number }>("v1/content/activities?" + new URLSearchParams({
      market_id: market.id, page: "1", pageSize: "1",
    }));
    return { id: market.id, total: activities.total };
  } catch {
    return null;
  }
});
const selection = ref({ q: "", category: "", page: 1 });
const q = computed({
  get: () => selection.value.q,
  set: (q) => { selection.value = { ...selection.value, q, page: 1 }; },
});
const category = computed({
  get: () => selection.value.category,
  set: (category) => { selection.value = { ...selection.value, category, page: 1 }; },
});
const gameSelection = ref({ id: "", name: "" });
const gameId = computed(() => gameSelection.value.id);
const gameKey = (name: string) => name.trim().toLocaleLowerCase();
const sort = ref<"newest" | "price_asc" | "price_desc" | "name">("newest");
const { data: games, error: gamesError, refresh: refreshGames } = await useAsyncData(
  "classified-games", () => $api.getJson<{data: Array<{id:string; name:string}>}>("v1/catalog/products?productType=game&page=1&pageSize=100&sort=name"),
);
const ready = ref(false);
const filterDisclosure = ref<HTMLDetailsElement>();
let desktopMedia: MediaQueryList | undefined;
function syncFilterDisclosure() {
  if (filterDisclosure.value && desktopMedia) filterDisclosure.value.open = desktopMedia.matches;
}
onMounted(() => {
  ready.value = true;
  desktopMedia = window.matchMedia('(min-width: 901px)');
  syncFilterDisclosure();
  desktopMedia.addEventListener('change', syncFilterDisclosure);
});
onBeforeUnmount(() => desktopMedia?.removeEventListener('change', syncFilterDisclosure));
const params = computed(() => {
  const { page, q, category } = selection.value;
  return new URLSearchParams({
    page: String(page),
    pageSize: "24",
    sort: sort.value,
    ...(q ? { q } : {}),
    ...(category ? { category_id: category } : {}),
    ...(gameId.value ? { game_id: gameId.value } : {}),
  }).toString();
});
const { data, status, error, refresh } = await useAsyncData<Page>(
  () => `classified-list:${params.value}:${gameSelection.value.name}`,
  () => gameSelection.value.name && !gameId.value ? Promise.resolve({ data: [], total: 0 }) : $api.getJson<Page>(`v1/marketplace/listings?${params.value}`),
);
const { data: categories, error: categoryError, refresh: refreshCategories } = await useAsyncData<Category[]>(
  "classified-categories",
  () => $api.getJson<Category[]>("v1/marketplace/listings/categories"),
);
const rows = computed(() => data.value?.data ?? []);
const gameOptions = computed(() => games.value?.data ?? []);
watch(games, () => {
  const current = gameSelection.value;
  if (current.name) {
    const id = games.value?.data.find(game => gameKey(game.name) === gameKey(current.name))?.id ?? "";
    if (id !== current.id) gameSelection.value = { ...current, id };
  }
});
const filtered = computed(() => Boolean(selection.value.q || selection.value.category || gameSelection.value.name));

function selectGame(name: string) {
  const id = games.value?.data.find(game => gameKey(game.name) === gameKey(name))?.id ?? "";
  gameSelection.value = { id, name };
  selection.value = { ...selection.value, page: 1 };
}
function resetFilters() {
  gameSelection.value = { id: "", name: "" };
  sort.value = "newest";
  selection.value = { q: "", category: "", page: 1 };
}

function movePage(offset: number) {
  selection.value = { ...selection.value, page: selection.value.page + offset };
}
</script>
<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / ตลาดไอดีเกม / ตลาดประกาศไอดีเกม</p>
    <div class="market-activity-link"><NuxtLink :to="marketActivity ? { path: '/activities', query: { market: marketActivity.id } } : '/activities'"><StoreIcon name="calendar" /> {{ marketActivity ? "กิจกรรมในตลาดนี้" : "กิจกรรม" }}<template v-if="marketActivity?.total"> ({{ marketActivity.total }})</template></NuxtLink></div>
    <section class="market-hero"><span><StoreIcon name="game" /> SocialOne Marketplace</span><h1>ตลาดไอดีเกม</h1>
      <p>รวมประกาศไอดีเกม ค้นหาง่าย และติดต่อผู้ขายโดยตรง</p><div class="hero-links"><span><StoreIcon name="shield" /> โหมดทดลอง</span><NuxtLink to="/help"><StoreIcon name="help" /> ศูนย์ช่วยเหลือ</NuxtLink></div>
    </section>
    <section class="game-select"><h2>เลือกเกมที่คุณสนใจ</h2>
      <div class="game-select-rail">
        <button type="button" :aria-pressed="!gameSelection.name" :disabled="!ready" @click="selectGame('')"><span class="game-select-art" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></span>ทั้งหมด</button>
        <button v-for="game in gameOptions" :key="game.id" type="button" :aria-pressed="gameKey(gameSelection.name) === gameKey(game.name)" :disabled="!ready" @click="selectGame(game.name)">
          <span class="game-select-art"><span>{{ game.name }}</span></span>{{ game.name }}
        </button>
      </div>
      <button v-if="gamesError" type="button" class="button-secondary" @click="refreshGames()">ลองโหลดเกมอีกครั้ง</button>
    </section>
    <p class="market-notice">ตรวจสอบสิทธิ์การโอนบัญชีและผู้ขายก่อนติดต่อ SocialOne ไม่มีระบบรับชำระเงินแทนผู้ลงประกาศ</p>
    <div class="listing-layout">
      <aside class="listing-filters"><details ref="filterDisclosure"><summary>
        <svg class="filter-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M6 12h12M9 18h6"/></svg>
        ตัวกรอง</summary>
        <fieldset><legend>เกม / แพลตฟอร์ม</legend>
          <label v-for="game in gameOptions" :key="game.name"><input type="checkbox" :checked="gameKey(gameSelection.name) === gameKey(game.name)" :disabled="!ready" @change="selectGame(gameKey(gameSelection.name) === gameKey(game.name) ? '' : game.name)"> {{ game.name }}</label>
        </fieldset>
        <label>หมวดหมู่
          <select v-model="category" :disabled="!ready || !categories?.length"><option value="">ทุกหมวดหมู่</option>
            <option v-for="item in categories" :key="item.id" :value="item.id">{{ item.name }}</option></select>
        </label>
        <button type="button" class="button-secondary filter-reset" :disabled="!ready" @click="resetFilters">ล้างตัวกรอง</button>
      </details></aside>
      <div class="listing-results">
        <div class="catalog-toolbar" role="search" aria-label="ค้นหาและกรองประกาศ">
          <span class="catalog-search"><StoreIcon name="search" aria-hidden="true" /><input v-model.trim="q" type="search" aria-label="ค้นหาประกาศ" placeholder="ค้นหาเกม ไอดี หรือรายละเอียดประกาศ" maxlength="120" :disabled="!ready"></span>
          <select v-model="sort" aria-label="เรียงประกาศ" :disabled="!ready" @change="selection.page = 1">
            <option value="newest">เรียงตาม: ล่าสุด</option><option value="price_asc">ราคาต่ำสุด</option><option value="price_desc">ราคาสูงสุด</option><option value="name">ชื่อ</option>
          </select>
        </div>
    <div v-if="categoryError" class="state-panel error-panel" role="alert">
      โหลดหมวดหมู่ไม่สำเร็จ
      <button type="button" class="button-secondary" :disabled="!ready" @click="refreshCategories()">ลองโหลดหมวดหมู่อีกครั้ง</button>
    </div>
    <div class="listing-results-heading"><h2>ประกาศล่าสุด</h2><span v-if="data?.total">{{ data.total }} รายการ</span></div>
    <div v-if="status === 'pending'" class="state-panel" role="status">กำลังโหลดประกาศ…</div>
    <div v-else-if="error" class="state-panel error-panel" role="alert">
      โหลดประกาศไม่สำเร็จ
      <button class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
    </div>
    <template v-else-if="!rows.length">
      <p class="empty-market-note" role="status">{{ filtered ? "ไม่พบประกาศตามคำค้นหรือตัวกรอง" : "ยังไม่มีประกาศที่เผยแพร่" }}</p>
    </template>
    <div v-else class="listing-results-content">

      <div class="listing-grid">
      <NuxtLink
        v-for="item in rows"
        :key="item.id"
        :to="`/marketplace/accounts/${item.id}`"
        class="listing-card"
        ><span class="listing-art" aria-hidden="true"><span>{{ item.details?.game?.name ?? "เกม" }}</span></span><span class="eyebrow">{{ item.details?.game?.name ?? "เกม" }}</span>
        <h2>{{ item.title }}</h2>
        <p>{{ item.description }}</p>
        <div v-if="item.details?.rank">แรงก์ {{ item.details.rank }}</div>
        <div v-if="item.details?.level">เลเวล {{ item.details.level }}</div>
        <strong v-if="item.details?.asking_price_minor">{{
          formatMinorUnits(
            item.details.asking_price_minor,
            item.details.currency_code ?? "THB",
          )
        }}</strong
        ><span v-if="item.contact_channels?.length"
          >ช่องทางติดต่อยืนยันแล้ว</span
        ></NuxtLink
      >
    </div>
      </div>
    <nav v-if="data?.total" class="pager" aria-label="หน้าตลาดประกาศไอดีเกม">
      <button type="button" class="button-secondary" :disabled="!ready || status === 'pending' || selection.page <= 1" @click="movePage(-1)">
        ก่อนหน้า</button
      ><span>หน้า {{ selection.page }}</span
      ><button
        type="button"
        class="button-secondary"
        :disabled="!ready || status === 'pending' || selection.page * 24 >= data.total"
        @click="movePage(1)"
      >
        ถัดไป
      </button>
    </nav>
      </div>
    </div>
  </section>
</template>
<style scoped>
.listing-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  gap: 12px;
}
.listing-card {
  padding: 17px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
  overflow-wrap: anywhere;
}
.listing-card h2 {
  font-size: 16px;
}
.listing-card p {
  color: var(--muted);
}
.listing-card > strong {
  display: block;
  margin: 10px 0;
  color: var(--primary);
}
.pager {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 14px;
  margin-top: 18px;
}
.catalog-toolbar select {
  min-height: 40px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
@media (min-width: 701px) {
  .catalog-toolbar input {
    min-width: 0;
  }
  .catalog-toolbar select {
    max-width: min(40%, 384px);
  }
}

.market-title-banner { display:flex; align-items:center; gap:14px; min-height:84px; padding:14px; margin:10px auto; border:1px solid var(--border); border-radius:10px; background:linear-gradient(105deg,var(--surface),var(--surface-soft)); }
.market-title-icon { display:grid; place-items:center; width:38px; height:38px; border:1px solid var(--border); border-radius:9px; color:var(--primary-text); background:var(--surface); font-size:23px; }
.market-title-icon svg { width:22px; height:22px; }
.market-title-banner h1 { margin:0; font-size:26px; line-height:1.3; font-weight:750; }
.market-title-banner p { margin:3px 0 0; color:var(--muted); font-size:14px; }

.market-hero { min-height:245px; padding:28px 40px; display:flex; flex-direction:column; justify-content:center; border-radius:12px; color:white; background:linear-gradient(90deg,#132a43,rgb(19 42 67 / 92%) 38%,rgb(19 42 67 / 15%)),url('/v49/fantasy-hero.webp') center / cover; }
.market-hero span, .market-hero a { font-size:14px; font-weight:700; color:#d3e6f8; }
.market-hero h1 { margin:10px 0; font-size:clamp(28px,3.4vw,48px); font-weight:800; }
.market-hero p { margin:0 0 12px; }
.game-select h2 { margin:14px 0 10px; font-size:20px; font-weight:750; }
.game-select-rail { display:grid; grid-auto-flow:column; grid-auto-columns:132px; gap:12px; overflow-x:auto; padding:2px; }
.game-select-rail button { border:0; background:none; color:var(--text); font-size:12px; font-weight:700; }
.game-select-art, .listing-art { display:grid; place-items:center; color:white; background:var(--primary) url('/v49/signature-background.webp') center / cover; border-radius:9px; }
.game-select-art { height:80px; margin-bottom:5px; font-family:"SocialOne Hand",cursive; font-size:18px; }
.game-select-rail [aria-pressed="true"] .game-select-art { outline:2px solid var(--primary); outline-offset:-2px; }
.market-notice { padding:8px 12px; margin:18px 0 12px; border:1px solid var(--border); border-left:3px solid var(--primary); border-radius:7px; background:var(--surface-soft); color:var(--muted); font-size:13px; }
.listing-card { padding:0 12px 12px; overflow:hidden; }
.listing-layout { display:grid; grid-template-columns:230px minmax(0,1fr); gap:12px; margin-top:12px; }
.listing-filters { align-self:start; border:1px solid var(--border); border-radius:10px; background:var(--surface); padding:12px; }
.listing-filters summary { cursor:pointer; font-weight:750; padding-bottom:10px; }
.filter-icon { display:none; width:20px; height:20px; flex:none; }
.listing-filters fieldset { border:0; border-top:1px solid var(--border); padding:8px 0; margin:0; }
.listing-filters legend { font-weight:700; }
.listing-filters label { display:flex; align-items:center; gap:8px; min-height:32px; font-size:13px; color:var(--muted); }
.listing-filters select, .filter-reset { width:100%; min-height:36px; padding:0 8px; border:1px solid var(--border); border-radius:7px; background:var(--surface); }
.listing-results { min-width:0; }
.listing-results .catalog-toolbar { margin:0; padding:4px; gap:6px; border:1px solid var(--border); border-radius:9px; background:var(--surface); }
.listing-results-heading { display:flex; align-items:center; justify-content:space-between; margin:12px 0 8px; }
.listing-results-heading h2 { font-size:20px; font-weight:750; margin:0; }
.listing-results-heading span { color:var(--muted); font-size:13px; }
.listing-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
.listing-art { height:auto; aspect-ratio:3 / 2; margin:0 -12px 10px; border-radius:9px 9px 0 0; font-family:"SocialOne Hand",cursive; font-size:clamp(22px,3vw,40px); }
@media(max-width:900px) { .listing-layout { grid-template-columns:minmax(0,1fr); } .listing-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
@media(max-width:700px) { .market-hero { min-height:190px; padding:18px; background-position:65% center; } .game-select-rail { grid-auto-columns:112px; } }

.market-hero { min-height:245px; background:linear-gradient(90deg,#112941 0%,rgb(18 42 67 / 90%) 38%,rgb(18 42 67 / 8%) 75%),url('/v49/fantasy-hero.webp') center 43% / cover; }
.market-hero > span, .hero-links { display:flex; align-items:center; gap:8px; }
.market-hero > span::before { content:none; }
.hero-links { gap:18px; color:#d3e6f8; font-size:14px; }
.hero-links a { display:inline-flex; align-items:center; gap:5px; }
.game-select-rail button:first-child .game-select-art { background:var(--surface-soft); color:var(--primary-text); font:700 28px system-ui; }
.listing-card { padding:0 12px 12px; }
@media(max-width:700px) { .market-hero { min-height:190px; background-position:65% 43%; } }

@media(max-width:900px) {
  .listing-filters { padding:0; }
  .listing-filters summary { display:flex; align-items:center; gap:10px; min-height:56px; padding:12px; list-style:none; }
  .listing-filters summary::-webkit-details-marker { display:none; }
  .listing-filters summary::after { content:''; width:9px; height:9px; margin-left:auto; margin-right:4px; border-right:2px solid var(--muted); border-bottom:2px solid var(--muted); transform:rotate(45deg); }
  .listing-filters details[open] summary::after { transform:rotate(225deg); }
  .listing-filters summary:focus-visible { outline:2px solid var(--primary); outline-offset:2px; border-radius:8px; }
  .filter-icon { display:inline-block; color:var(--primary-text); }
  .listing-filters fieldset, .listing-filters details > label, .listing-filters .filter-reset { margin-left:12px; margin-right:12px; }
  .listing-filters .filter-reset { width:calc(100% - 24px); margin-bottom:12px; }
}
@media(max-width:700px) {
  .market-hero { min-height:230px; padding:18px; background-position:65% 43%; }
  .market-hero h1 { font-size:28px; }
  .hero-links { flex-wrap:wrap; gap:10px 14px; }
  .game-select-rail { grid-auto-columns:96px; }
  .game-select h2::before { content:'◆'; color:var(--primary); font-size:11px; margin-right:7px; vertical-align:2px; }
}
.market-activity-link { display:flex; justify-content:flex-end; margin:10px 0 8px; }
.market-activity-link a { display:inline-flex; align-items:center; gap:7px; min-height:34px; padding:5px 10px; color:var(--text); background:var(--surface); border:1px solid var(--border); border-radius:7px; font-size:14px; font-weight:700; text-decoration:none; }
.market-activity-link a:hover { border-color:var(--primary); }
.market-activity-link a:focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.market-activity-link svg, .market-hero > span svg { width:17px; height:17px; }
.game-select-art svg { width:27px; height:27px; }
.game-select-rail button:first-child[aria-pressed="true"] .game-select-art { outline:none; }
@media(max-width:700px) {
  .market-activity-link { justify-content:flex-start; }
  .market-hero h1 { font-size:26px; }
  .game-select h2 { font-size:16px; }
  .game-select-art { font-size:12px; }
}
.empty-market-copy {display:grid;align-content:space-between;gap:12px;min-height:100px;padding:12px}
.empty-market-copy i, .empty-market-categories i {display:block;height:9px;width:55%;border-radius:4px;background:var(--surface-soft)}
.empty-market-copy i:nth-child(2) {width:75%}
.empty-market-copy i:nth-child(3) {width:32%}
.empty-market-note {margin:8px 0;color:var(--muted);font-size:14px}
</style>

<style scoped>
.game-select h2::before, .listing-results-heading h2::before { content:"◆"; color:var(--primary); font-size:9px; margin-right:7px; vertical-align:middle; }
.empty-market-note { padding:16px; border:1px solid var(--border); border-radius:10px; background:var(--surface); }
.market-hero { position:relative; overflow:hidden; }
.market-hero::after { content:""; position:absolute; pointer-events:none; inset:10px auto 10px 10px; width:47px; border:1px solid rgb(193 221 245 / 28%); border-right:0; border-radius:12px 0 0 12px; mask-image:linear-gradient(#000 0 20%,transparent 20% 80%,#000 80%); }
@media(max-width:700px) { .market-hero::after { inset:8px auto 8px 8px; width:34px; border-radius:10px 0 0 10px; } }
</style>

<style scoped>
.catalog-search { position:relative; display:block; flex:1; min-width:0; }
.catalog-search .store-icon { position:absolute; left:12px; top:50%; transform:translateY(-50%); width:20px; height:20px; color:var(--primary-text); pointer-events:none; }
.catalog-search input { width:100%; padding-left:40px; }
@media(max-width:700px) { .catalog-search { flex-basis:100%; } }
</style>
