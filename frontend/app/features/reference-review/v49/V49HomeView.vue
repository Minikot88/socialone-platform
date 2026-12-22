<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { CreditCard, Gamepad2, Headphones, Layers3, Smartphone, Tag, UserRound } from 'lucide-vue-next'
import { useV49MockStore } from './mock-store'
import type { V49Screen } from './screen-registry'
import activityEsports from '../../../assets/v49/activity-esports-arena.webp'
import activityRov from '../../../assets/v49/activity-rov-skin.webp'
import controllerBanner from '../../../assets/v49/socialone-controller-banner.webp'
import fantasyHero from '../../../assets/v49/fantasy-hero.webp'
import membershipSketch from '../../../assets/v49/membership-brand-sketches.png'
import utilitySketch from '../../../assets/v49/utility-brand-sketches.png'
import gameCrystal from '../../../assets/preview-atlas/crystal-board.jpg'
import gameStadium from '../../../assets/preview-atlas/night-stadium.jpg'
import gameArcade from '../../../assets/preview-atlas/neon-arcade.jpg'

defineProps<{ screen: V49Screen }>()
const store = useV49MockStore()
const activeSlide = ref(0)
const paused = ref(false)
const activityMarket = ref('all')
const activityQuery = ref('')
const reviewMarket = ref('all')
const helpfulIds = ref<string[]>([])
const notice = ref('')
const heroQuery = ref('')
const router = useRouter()
function searchStorefront() {
  const q = heroQuery.value.trim()
  if (q) void router.push({ path: '/preview/v49/2', query: { q } })
  else notice.value = 'กรุณากรอกคำค้นหา'
}

const imageMap = {
  rov: activityRov,
  esports: activityEsports,
  hero: fantasyHero,
  controller: controllerBanner,
  membership: membershipSketch,
  utility: utilitySketch,
} as const

const publishedActivities = computed(() => store.repositories.activities.list().filter(a => a.status === 'published'))
const filteredActivities = computed(() => {
  const q = activityQuery.value.trim().toLowerCase()
  return store.repositories.activities.list().filter(a =>
    (activityMarket.value === 'all' || a.market === activityMarket.value) &&
    (!q || `${a.title} ${a.summary} ${a.gameTag ?? ''}`.toLowerCase().includes(q)),
  )
})
const featuredItems = computed(() => store.repositories.catalog.listPublished().slice(0, 6))
const featuredGames = computed(() => store.repositories.catalog.listPublished('games'))
const gameArtwork = [gameCrystal, gameStadium, gameArcade]
const currentSlide = computed(() => publishedActivities.value[activeSlide.value % Math.max(1, publishedActivities.value.length)])
const money = (minor: number) => `฿${(minor / 100).toFixed(2)}`

const markets = [
  { icon: Gamepad2, title: 'เติมเกม', desc: 'UID / OpenID แพ็กเกจตัวอย่าง', to: '/preview/v49/6' },
  { icon: Layers3, title: 'บริการโซเชียล', desc: 'วางแผนคอนเทนต์และตรวจช่องทาง', to: '/preview/v49/13' },
  { icon: UserRound, title: 'ตลาดไอดีเกม', desc: 'ประกาศไอดีเกมและรายละเอียด', to: '/preview/v49/18' },
  { icon: Headphones, title: 'อุปกรณ์เกมมิ่ง', desc: 'เทียบสเปกและร้านค้าพันธมิตร', to: '/preview/v49/22' },
  { icon: Tag, title: 'สมาชิกดิจิทัล', desc: 'แพ็กเกจ Streaming & AI', to: '/preview/v49/26' },
  { icon: Smartphone, title: 'เติมเงินมือถือ', desc: 'AIS / TRUE / DTAC จำลอง', to: '/preview/v49/107' },
  { icon: CreditCard, title: 'บัตรเติมเงิน', desc: 'บัตรเติมเงินตัวอย่าง หลายมูลค่า', to: '/preview/v49/108' },
]

const demoReviews = [
  { id: 'REV-1', author: 'PlayerTH (ตัวอย่าง)', market: 'games', rating: '5/5', text: 'เลือกแพ็กเกจและตรวจ UID ก่อนชำระได้ชัดเจน' },
  { id: 'REV-2', author: 'CreatorDemo (ตัวอย่าง)', market: 'social', rating: '5/5', text: 'คำนวณยอดรวมต่อ URL ชัดเจน ไม่มีค่าใช้จ่ายแอบแฝง' },
  { id: 'REV-3', author: 'GearTester (ตัวอย่าง)', market: 'gear', rating: '4/5', text: 'ตารางเทียบสเปกและข้อเสนอร้านค้าดูง่ายทั้งมือถือและเดสก์ท็อป' },
]
const visibleReviews = computed(() => demoReviews.filter(r => reviewMarket.value === 'all' || r.market === reviewMarket.value))

function stepSlide(delta: number) {
  const len = publishedActivities.value.length
  if (!len) return
  activeSlide.value = (activeSlide.value + delta + len) % len
  notice.value = `กำลังแสดงกิจกรรมที่ ${(activeSlide.value % len) + 1}`
}
function toggleHelpful(id: string) {
  helpfulIds.value = helpfulIds.value.includes(id) ? helpfulIds.value.filter(x => x !== id) : [...helpfulIds.value, id]
  notice.value = 'บันทึกการให้คะแนนรีวิวตัวอย่างแล้ว'
}

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!reduced) {
    timer = setInterval(() => {
      if (!paused.value) stepSlide(1)
    }, 5000)
  }
})
onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<template>
  <section class="v49-home v49-user-panel" :data-screen-id="screen.id">
    <template v-if="screen.id === 1">
      <div class="v49-home__hero">
        <img :src="fantasyHero" alt="ตัวละครแฟนตาซีในโลกเกมดิจิทัล" class="v49-home__hero-art">
        <div class="v49-home__hero-copy">
          <p class="v49-home__eyebrow">🎮 SocialOne Marketplace</p>
          <h1>โลกแห่งเกมและ<br><span>ไลฟ์สไตล์ดิจิทัล</span></h1>
          <p>เติมเกม ค้นหาสินค้า และบริการดิจิทัลในที่เดียว</p>
          <div class="v49-home__cta">
            <RouterLink to="/preview/v49/6">เริ่มเติมเกม</RouterLink>
          </div>
          <div class="v49-home__trust"><span>♢ โหมดทดลอง</span><RouterLink to="/preview/v49/61">ⓘ ศูนย์ช่วยเหลือ</RouterLink></div>
        </div>
      </div>

      <form class="v49-home__search" role="search" @submit.prevent="searchStorefront">
        <span aria-hidden="true">⌕</span>
        <input v-model="heroQuery" type="search" aria-label="ค้นหาเกม บริการ หรือกิจกรรม" placeholder="ค้นหาเกม บริการ หรือกิจกรรม...">
        <button type="submit">ค้นหา</button>
      </form>

      <section class="v49-home__services" aria-label="ตลาดทั้งหมด 7 หมวด">
        <h2>◆ เลือกบริการที่ต้องการ</h2>
        <div class="v49-home__service-grid">
          <RouterLink v-for="m in markets" :key="m.to" :to="m.to" class="v49-home__card">
            <span class="v49-home__service-icon" aria-hidden="true"><component :is="m.icon" :size="23" /></span>
            <strong>{{ m.title }}</strong>
            <small>{{ m.desc }}</small>
          </RouterLink>
        </div>
      </section>

      <section
        v-if="currentSlide"
        class="v49-carousel"
        aria-label="กิจกรรมเด่น 16:9"
        tabindex="0"
        @mouseenter="paused = true"
        @mouseleave="paused = false"
        @focusin="paused = true"
        @focusout="paused = false"
        @keydown.left.prevent="stepSlide(-1)"
        @keydown.right.prevent="stepSlide(1)"
      >
        <h2>◆ กิจกรรมเกมและอีเวนต์</h2>
        <div class="v49-carousel__frame">
          <img :src="imageMap[currentSlide.imageKey]" :alt="currentSlide.title">
          <div class="v49-carousel__overlay">
            <span>{{ currentSlide.startDate }} – {{ currentSlide.endDate }}</span>
            <h3>{{ currentSlide.title }}</h3>
            <p>{{ currentSlide.summary }}</p>
            <RouterLink to="/preview/v49/4">ดูรายละเอียดกิจกรรม</RouterLink>
          </div>
        </div>
        <div class="v49-carousel__dots">
          <button type="button" aria-label="สไลด์ก่อนหน้า" @click="stepSlide(-1)">←</button>
          <button
            v-for="(item, idx) in publishedActivities"
            :key="item.id"
            type="button"
            :aria-current="idx === activeSlide % publishedActivities.length ? 'true' : undefined"
            @click="activeSlide = idx"
          >{{ idx + 1 }}</button>
          <button type="button" aria-label="สไลด์ถัดไป" @click="stepSlide(1)">→</button>
        </div>
      </section>

      <section class="v49-featured" aria-label="แพ็กเกจเกมแนะนำ">
        <div class="v49-featured__heading"><h2>เกมยอดนิยม</h2><RouterLink to="/preview/v49/6">ดูเกมทั้งหมด →</RouterLink></div>
        <div class="v49-featured__grid">
          <RouterLink v-for="(item, index) in featuredGames" :key="item.id" :to="{ path: '/preview/v49/7', query: { item: item.id } }" class="v49-featured__card">
            <img :src="gameArtwork[index % gameArtwork.length]" alt="" loading="lazy">
            <div><strong>{{ item.category || item.title }}</strong><small>เริ่มต้น {{ money(item.priceMinor) }}</small><span>เลือกแพ็กเกจ →</span></div>
          </RouterLink>
        </div>
      </section>

      <section aria-label="สินค้าแนะนำตัวอย่าง">
        <h3>รายการแนะนำ (เชื่อม Catalog กลาง)</h3>
        <div class="v49-home__grid">
          <article v-for="item in featuredItems" :key="item.id" class="v49-home__card">
            <small>{{ item.market }}</small>
            <strong>{{ item.title }}</strong>
            <p>{{ item.description }}</p>
            <b>{{ money(item.priceMinor) }}</b>
          </article>
        </div>
      </section>
    </template>

    <template v-else-if="screen.id === 3">
      <div class="v49-home__toolbar">
        <label>ค้นหากิจกรรม<input v-model="activityQuery" type="search" placeholder="ชื่อกิจกรรม หรือเกม"></label>
        <label>หมวดตลาด
          <select v-model="activityMarket">
            <option value="all">ทุกหมวด</option>
            <option value="games">เติมเกม</option>
            <option value="gear">อุปกรณ์เกมมิ่ง</option>
            <option value="prepaid">บัตรเติมเงิน</option>
          </select>
        </label>
      </div>
      <div class="v49-home__grid">
        <article v-for="act in filteredActivities" :key="act.id" class="v49-home__card">
          <img :src="imageMap[act.imageKey]" :alt="act.title" class="v49-home__thumb">
          <small>{{ act.status }} · {{ act.startDate }} ถึง {{ act.endDate }}</small>
          <h3>{{ act.title }}</h3>
          <p>{{ act.summary }}</p>
          <RouterLink to="/preview/v49/4">เปิดรายละเอียด</RouterLink>
          <button type="button" @click="notice = `ติดตามกิจกรรม ${act.title} แล้ว`">ติดตามกิจกรรม</button>
        </article>
      </div>
    </template>

    <template v-else-if="screen.id === 4">
      <article v-if="publishedActivities[0]" class="v49-home__detail">
        <img :src="imageMap[publishedActivities[0].imageKey]" :alt="publishedActivities[0].title" class="v49-home__thumb">
        <h2>{{ publishedActivities[0].title }}</h2>
        <p>ระยะเวลา: {{ publishedActivities[0].startDate }} – {{ publishedActivities[0].endDate }}</p>
        <p>{{ publishedActivities[0].summary }}</p>
        <div class="v49-home__cta">
          <button type="button" @click="notice = 'บันทึกการติดตามกิจกรรมตัวอย่างแล้ว'">แจ้งเตือนกิจกรรม</button>
          <RouterLink to="/preview/v49/6">ไปที่ตลาดเกม</RouterLink>
          <RouterLink to="/preview/v49/3">กลับหน้ารวมกิจกรรม</RouterLink>
        </div>
      </article>
    </template>

    <template v-else>
      <div class="v49-home__toolbar">
        <label>กรองตามบริการ
          <select v-model="reviewMarket">
            <option value="all">ทุกบริการ</option>
            <option value="games">เติมเกม</option>
            <option value="social">บริการโซเชียล</option>
            <option value="gear">อุปกรณ์เกมมิ่ง</option>
          </select>
        </label>
      </div>
      <div class="v49-home__grid">
        <article v-for="rev in visibleReviews" :key="rev.id" class="v49-home__card">
          <small>{{ rev.author }} · {{ rev.rating }}</small>
          <p>{{ rev.text }}</p>
          <button type="button" @click="toggleHelpful(rev.id)">
            {{ helpfulIds.includes(rev.id) ? 'มีประโยชน์แล้ว ✓' : 'มีประโยชน์' }}
          </button>
        </article>
      </div>
    </template>
    <p v-if="notice" role="status">{{ notice }}</p>
  </section>
</template>

<style scoped>
.v49-home { display: grid; gap: 1.25rem; }
.v49-home__hero { position: relative; min-block-size: 24.3rem; overflow: hidden; border: 1px solid #24496d; border-radius: 13px; background: #081b36; color: #fff; }
.v49-home__hero-art { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; }
.v49-home__hero::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg,#081b36f2 0%,#081b36b8 36%,transparent 75%); pointer-events: none; }
.v49-home__hero-copy { position: relative; z-index: 1; display: grid; align-content: center; inline-size: 48%; min-block-size: 24.3rem; padding: 2.75rem; }
.v49-home__hero-copy h1 { margin: .3rem 0 1rem; font-size: clamp(2.5rem, 4vw, 4rem); line-height: 1.05; letter-spacing: -.035em; }
.v49-home__hero-copy h1 span { color: #b8dcff; }
.v49-home__eyebrow { color: #dcecff; font-weight: 800; }
.v49-home__cta { display: flex; flex-wrap: wrap; gap: .6rem; margin-block-start: .75rem; }
.v49-home__cta a { display: inline-flex; align-items: center; min-block-size: 2.75rem; padding: .5rem 1rem; border-radius: 8px; background: #205b9c; color: #fff; font-weight: 800; text-decoration: none; }
.v49-home__cta a:not(:first-child) { background: var(--v49-surface-soft); color: var(--v49-text); border: 1px solid var(--v49-line); }
.v49-home__trust { display: flex; gap: 1.25rem; margin-block-start: 1rem; font-weight: 700; }
.v49-home__trust a { color: #dcecff; text-decoration: none; }
.v49-home__search { position: relative; z-index: 2; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: .7rem; inline-size: min(47.5rem, calc(100% - 2rem)); min-block-size: 3.35rem; margin: -2.55rem auto 0; padding: .35rem .45rem .35rem 1rem; border: 1px solid var(--v49-line); border-radius: 12px; background: var(--v49-surface); box-shadow: 0 10px 30px #10243d1c; }
.v49-home__search input { min-block-size: 2.5rem; border: 0; outline: 0; background: transparent; }
.v49-home__search button { min-block-size: 2.55rem; padding-inline: 1.5rem; border: 0; border-radius: 8px; color: #fff; background: #205b9c; font-weight: 800; }
.v49-home__services h2, .v49-carousel h2 { margin-block: 0 .7rem; font-size: 1.25rem; }
.v49-home__services h2::first-letter, .v49-carousel h2::first-letter { color: #2876bd; }
.v49-home__service-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .75rem; }
.v49-home__service-grid .v49-home__card { place-items: center; min-block-size: 8rem; text-align: center; border-radius: 16px; transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease; }
.v49-home__service-grid .v49-home__card:hover { transform: translateY(-3px); border-color: var(--v49-primary); box-shadow: 0 8px 22px #10243d16; }
@media (prefers-reduced-motion: reduce) { .v49-home__service-grid .v49-home__card { transition: none; } .v49-home__service-grid .v49-home__card:hover { transform: none; } }
.v49-home__service-icon { display: grid; place-items: center; inline-size: 2.75rem; block-size: 2.75rem; border: 1px solid #c7d9ec; border-radius: 9px; color: #205b9c; background: #eaf2fb; font-size: 1.4rem; }
.v49-carousel { display: grid; gap: .6rem; }
.v49-carousel__frame { position: relative; inline-size: 100%; aspect-ratio: 16 / 9; max-block-size: 24rem; overflow: hidden; border-radius: 13px; border: 1px solid var(--v49-line); background: #0f1a2b; }
.v49-carousel__frame img { inline-size: 100%; block-size: 100%; object-fit: cover; opacity: .78; }
.v49-carousel__overlay { position: absolute; inset: auto 0 0 0; padding: 1.25rem; color: #fff; background: linear-gradient(transparent, #091322e6); display: grid; gap: .35rem; }
.v49-carousel__overlay a { inline-size: fit-content; padding: .4rem .85rem; border-radius: 8px; background: #ff7b2c; color: #111; font-weight: 800; text-decoration: none; }
.v49-carousel__dots { display: flex; gap: .4rem; justify-content: center; }
.v49-carousel__dots button { min-inline-size: 2.75rem; min-block-size: 2.75rem; border: 1px solid var(--v49-line); border-radius: 8px; background: var(--v49-surface); color: var(--v49-text); font-weight: 700; }
.v49-carousel__dots button[aria-current="true"] { background: #205b9c; color: #fff; }
.v49-home__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: .75rem; }
.v49-featured__heading { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-block-end: .7rem; }
.v49-featured__heading h2 { margin: 0; font-size: 1.25rem; }
.v49-featured__heading a { color: var(--v49-primary); font-weight: 700; }
.v49-featured__grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,12rem),1fr)); gap: .8rem; }
.v49-featured__card { overflow: hidden; border: 1px solid var(--v49-line); border-radius: 14px; background: var(--v49-surface); color: inherit; text-decoration: none; }
.v49-featured__card img { display: block; inline-size: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
.v49-featured__card > div { display: grid; gap: .35rem; padding: .85rem; }
.v49-featured__card small { color: var(--v49-sub); }
.v49-featured__card span { color: var(--v49-primary); font-weight: 700; }
.v49-featured__card:hover { border-color: var(--v49-primary); }
.v49-home__card, .v49-home__detail, .v49-home__toolbar { display: grid; gap: .45rem; padding: 1rem; border: 1px solid var(--v49-line); border-radius: 10px; background: var(--v49-surface); color: inherit; text-decoration: none; }
.v49-home__toolbar { grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); }
.v49-home__toolbar label { display: grid; gap: .3rem; font-weight: 700; }
.v49-home__toolbar :is(input, select) { min-block-size: 2.75rem; padding: .5rem .7rem; border: 1px solid var(--v49-control-line); border-radius: 8px; }
.v49-home__thumb { inline-size: 100%; block-size: 10rem; object-fit: cover; border-radius: 8px; }
.v49-home__card button { min-block-size: 2.75rem; border: 1px solid var(--v49-line); border-radius: 8px; background: var(--v49-surface-soft); color: var(--v49-text); font-weight: 700; }
@media (max-width: 900px) { .v49-home__service-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 640px) { .v49-home__hero { min-block-size: 27rem; }.v49-home__hero-art { object-position: 67% center; opacity: .62; }.v49-home__hero-copy { inline-size: 100%; min-block-size: 27rem; padding: 1.5rem; background: linear-gradient(90deg,#081b36e8 15%,transparent); }.v49-home__hero-copy h1 { font-size: 2.55rem; }.v49-home__service-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }.v49-home__search { margin-block-start: -2rem; }.v49-home__detail { position: relative; }.v49-home__detail .v49-home__thumb { block-size: 27.5rem; filter: brightness(.12) saturate(.25); }.v49-home__detail > h2 { position: relative; z-index: 1; margin: -4.5rem .75rem 2rem; color: #fff; } }
</style>
