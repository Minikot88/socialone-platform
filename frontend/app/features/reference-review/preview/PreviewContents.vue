<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import {
  ArrowRight, CalendarDays, Clock3, Gamepad2, Gift, HelpCircle,
  MessageSquare, Newspaper, Search, ShieldCheck, Sparkles, Star, Ticket,
} from 'lucide-vue-next'
import { editorialStories, helpQuestions, previewPolicies, previewReviews, type PreviewReview } from './content-data'
import type { PreviewCatalogState } from './market-data'
import { usePreviewCopy } from './preview-i18n'
import { previewContentsCopy, previewHomeReviewCopy } from './preview-contents-copy'
import GameTypographyCover from '../../game-topup/components/GameTypographyCover.vue'
import HomepageHero from '../../../components/HomepageHero.vue'
import HomepageMarketCards from '../../../components/HomepageMarketCards.vue'
import HomepageMarketsShowcase from '../../../components/HomepageMarketsShowcase.vue'
import { selectFeaturedGames } from '../../game-topup/services/game-display'
import '../../game-topup/components/homepage-game-row.css'

const props = defineProps<{
  section: string
  page: string
  games: readonly { id: number; name: string; price: number | null }[]
  catalogState: PreviewCatalogState
}>()
const emit = defineEmits<{ retryCatalog: [] }>()
const { t, locale } = useI18n()
const route = useRoute()
const { copy, pageLabel } = usePreviewCopy()
const contents = computed(() => previewContentsCopy(locale.value))
const homeCopy = computed(() => previewHomeReviewCopy(locale.value))

function localized(key: string, thai: string) {
  return locale.value === 'th' ? thai : t(key)
}

const editorialShortcuts = [
  { to: 'promotions', icon: Gift }, { to: 'news', icon: Newspaper },
  { to: 'skins', icon: Sparkles }, { to: 'events', icon: CalendarDays },
] as const
const storyTypes = {
  promotions: { key: 'common.promotions', title: 'โปรโมชั่น', intro: 'promotionsIntro' },
  news: { key: 'common.news', title: 'ข่าวเกม', intro: 'newsIntro' },
  skins: { key: 'content.005', title: 'สกินใหม่', intro: 'skinsIntro' },
  events: { key: 'content.006', title: 'กิจกรรม', intro: 'eventsIntro' },
  calendar: { key: 'common.events', title: 'ปฏิทินกิจกรรม', intro: 'calendarIntro' },
  articles: { key: 'common.guides', title: 'บทความ', intro: 'articlesIntro' },
} as const
const policyIntroKeys = {
  terms: 'termsIntro',
  privacy: 'privacyIntro',
  refunds: 'refundsIntro',
  affiliate: 'affiliateIntro',
} as const
const supportCategories = [
  { id: 'all', key: 'common.all', label: 'ทั้งหมด' },
  { id: 'orders', key: 'help.gameGuides', label: 'การเติมเกม' },
  { id: 'payments', key: 'help.paymentGuides', label: 'การชำระเงิน' },
  { id: 'accounts', key: 'common.account', label: 'บัญชีและประกาศ' },
] as const
const featureTitles = ['Garena RoV', 'Garena Free Fire', 'Valorant', 'Magic Chess: Go Go', 'Blood Strike', 'Mobile Legends: Bang Bang', 'Genshin Impact']
const days = [
  { date: '2026-12-19', number: '19', label: 'เสาร์ 19 ธ.ค.' },
  { date: '2026-12-20', number: '20', label: 'อาทิตย์ 20 ธ.ค.' },
]
const query = ref('')
const dialog = ref<HTMLDialogElement>()
const selected = ref<(typeof editorialStories)[number]>()
const category = ref<(typeof supportCategories)[number]['id']>('all')
const issueType = ref('packages')
const subject = ref('')
const description = ref('')
const submitted = ref('')
const subjectError = ref(false)
const day = ref(days[0]!.date)
const policy = computed(() => previewPolicies[props.page as keyof typeof previewPolicies])
const policyIntro = computed(() => contents.value[policyIntroKeys[props.page as keyof typeof policyIntroKeys]])
const storyView = computed(() => storyTypes[props.page as keyof typeof storyTypes] ?? storyTypes.articles)
const name = computed(() => pageLabel('stories', props.page, storyView.value.title))
const assetLabel = computed(() => locale.value === 'th' ? 'Preview Asset' : copy('previewAsset'))
const searchTerm = computed(() => query.value.trim().toLocaleLowerCase())
const visibleStories = computed(() => editorialStories.filter(story => {
  const belongs = props.page === 'calendar' ? story.type === 'events' && story.day === day.value : story.type === props.page
  return belongs && matchSearch(story.title, story.summary)
}))
const visibleQuestions = computed(() => helpQuestions.filter(question =>
  (category.value === 'all' || category.value === question.category) && matchSearch(question.title, question.answer),
))
const homeGames = computed(() => {
  const preferred = featureTitles.flatMap(feature => {
    const game = props.games.find(row => row.name.toLowerCase() === feature.toLowerCase())
    return game ? [game] : []
  })
  return selectFeaturedGames(preferred, props.games)
})
const price = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'THB' }))
const ratingNumber = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1, minimumFractionDigits: 1 }))
const date = computed(() => new Intl.DateTimeFormat(locale.value, {
  weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
}))
const reviews = ref([...previewReviews])
const reviewGame = ref('')
const reviewRating = ref(0)
const reviewSince = ref('')
const reviewNotice = ref(false)
const reviewsSection = ref<HTMLElement>()
const reviewDialog = ref<HTMLDialogElement>()
const activeReview = ref<PreviewReview>()
const draftGame = ref('')
const draftRating = ref(5)
const draftBody = ref('')
const draftError = ref(false)
const reviewGameOptions = computed(() => [...new Set([...props.games.map(game => game.name), ...reviews.value.map(review => review.game)])]
  .sort((left, right) => left.localeCompare(right, locale.value)))
const ratingLevels = [5, 4, 3, 2, 1]
const ratingSummary = computed(() => ({
  count: reviews.value.length,
  average: ratingNumber.value.format(reviews.value.reduce((total, review) => total + review.rating, 0) / reviews.value.length),
  distribution: ratingLevels.map(level => ({ level, count: reviews.value.filter(review => review.rating === level).length })),
}))
const visibleReviews = computed(() => reviews.value.filter(review =>
  (!reviewGame.value || review.game === reviewGame.value)
  && (!reviewRating.value || review.rating === reviewRating.value)
  && (!reviewSince.value || review.date >= reviewSince.value),
))
const linkedReviewGame = computed(() => props.games.find(game => String(game.id) === route.query.reviewGame)?.name)

watch(linkedReviewGame, (game) => {
  reviewGame.value = game ?? ''
}, { immediate: true })

watch([() => route.hash, reviewsSection], ([hash, section]) => {
  if (hash === '#preview-reviews') section?.scrollIntoView()
}, { flush: 'post' })

watch(() => [props.section, props.page], () => {
  query.value = ''
  category.value = 'all'
  issueType.value = 'packages'
  subject.value = ''
  description.value = ''
  submitted.value = ''
  subjectError.value = false
  day.value = days[0]!.date
  dialog.value?.close()
})

function matchSearch(...texts: string[]) {
  return texts.some(text => text.toLocaleLowerCase().includes(searchTerm.value))
}

function formatDate(value: string) {
  return date.value.format(new Date(value))
}

function formatReadingTime(minutes: number) {
  return new Intl.NumberFormat(locale.value, { style: 'unit', unit: 'minute', unitDisplay: 'short' }).format(minutes)
}

function showStory(story: (typeof editorialStories)[number]) {
  selected.value = story
  dialog.value?.showModal()
}

function submitSupportRequest() {
  subjectError.value = subject.value.length < 4 || subject.value.length > 80
  submitted.value = subjectError.value ? '' : subject.value
}

async function showReview(review?: PreviewReview) {
  activeReview.value = review
  if (!review) {
    draftGame.value = reviewGame.value || homeGames.value[0]?.name || reviewGameOptions.value[0] || ''
    draftRating.value = 5
    draftBody.value = ''
    draftError.value = false
  }
  await nextTick()
  reviewDialog.value?.showModal()
}

function submitReview() {
  draftError.value = !reviewGameOptions.value.includes(draftGame.value)
    || !ratingLevels.includes(draftRating.value) || draftBody.value.length < 10 || draftBody.value.length > 300
  if (draftError.value) return
  reviews.value.unshift({
    id: `preview-${reviews.value.length}`,
    game: draftGame.value,
    rating: draftRating.value,
    date: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' }),
    body: draftBody.value,
  })
  reviewGame.value = ''
  reviewRating.value = 0
  reviewSince.value = ''
  reviewNotice.value = true
  reviewDialog.value?.close()
}
</script>

<template>
  <div v-if="section === 'home'" class="preview-overview">
    <HomepageHero :subtitle="homeCopy.heroDescription">
      {{ homeCopy.heroTitle }}
      <template #actions>
        <a href="#preview-markets">{{ homeCopy.explore }} <ArrowRight :size="16" aria-hidden="true" /></a>
      </template>
    </HomepageHero>

    <HomepageMarketCards id="preview-markets" preview />

    <section class="preview-home-band" aria-labelledby="featured-games-label">
      <header class="home-band-header">
        <div><Gamepad2 :size="20" aria-hidden="true" /><h2 id="featured-games-label">{{ localized('storefront.featuredGamesTitle', 'เกมยอดนิยม') }}</h2></div>
        <LocaleLink to="/preview/games">{{ localized('storefront.allGamesTitle', 'ดูแค็ตตาล็อก') }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
      </header>
      <div v-if="homeGames.length" class="home-popular-row">
        <LocaleLink v-for="game in homeGames" :key="game.id" :to="{ path: '/preview/games/details', query: { game: String(game.id) } }" class="featured-game-tile">
          <GameTypographyCover :name="game.name" />
          <div class="home-popular-copy">
            <strong>{{ game.name }}</strong>
            <small>{{ game.price == null ? localized('common.details', 'ดูรายละเอียด') : localized('common.fromPrice', 'เริ่มต้น') + ' ' + price.format(game.price / 100) }}</small>
            <ArrowRight class="home-popular-arrow" :size="17" aria-hidden="true" />
          </div>
        </LocaleLink>
      </div>
      <p v-else-if="catalogState === 'loading'" role="status">{{ localized('common.loadingPage', 'กำลังโหลดเกมแนะนำ') }}</p>
      <div v-else-if="catalogState === 'error'" class="preview-actions">
        <p role="alert">{{ localized('storefront.catalogUnavailable', 'ขณะนี้โหลดเกมแนะนำไม่ได้') }}</p>
        <button type="button" @click="emit('retryCatalog')">{{ locale === 'th' ? 'ลองโหลดใหม่' : copy('retry') }}</button>
      </div>
      <LocaleLink v-else to="/preview/games">{{ localized('storefront.allGamesTitle', 'เปิดแค็ตตาล็อกเพื่อดูรายการเกมที่มีอยู่') }}</LocaleLink>
    </section>

    <HomepageMarketsShowcase preview />

    <section class="preview-home-band" aria-labelledby="home-stories-label">
      <header class="home-band-header">
        <div><CalendarDays :size="20" aria-hidden="true" /><h2 id="home-stories-label">{{ homeCopy.newsAndPerks }}</h2></div>
      </header>
      <nav class="home-editorial-shortcuts" :aria-label="homeCopy.newsAndPerks">
        <LocaleLink v-for="entry in editorialShortcuts" :key="entry.to" :to="'/preview/stories/' + entry.to" class="preview-card">
          <component :is="entry.icon" :size="20" aria-hidden="true" />{{ localized(storyTypes[entry.to].key, storyTypes[entry.to].title) }}
        </LocaleLink>
      </nav>
    </section>

    <section id="preview-reviews" ref="reviewsSection" class="preview-home-band home-review-section" aria-labelledby="home-reviews-label">
      <header class="home-band-header">
        <div><Star :size="20" aria-hidden="true" /><h2 id="home-reviews-label">{{ homeCopy.reviews }}</h2></div>
        <button type="button" class="content-button content-button-secondary" @click="showReview()">{{ homeCopy.write }}</button>
      </header>
      <div class="home-reviews-layout">
        <section class="preview-card home-rating-summary" :aria-label="homeCopy.rating">
          <p>{{ homeCopy.examples }}</p>
          <strong class="home-rating-average"><Star :size="24" aria-hidden="true" />{{ ratingSummary.average }} / 5</strong>
          <small>{{ homeCopy.reviews }} ({{ ratingSummary.count }})</small>
          <div v-for="row in ratingSummary.distribution" :key="row.level" class="home-rating-row">
            <span>{{ row.level }}</span><meter :value="row.count" :max="ratingSummary.count" :aria-label="`${homeCopy.rating} ${row.level}`" /><span>{{ row.count }}</span>
          </div>
        </section>
        <div class="home-review-results">
          <div class="content-search home-review-filters">
            <label>{{ copy('games') }}<select v-model="reviewGame"><option value="">{{ copy('all') }}</option><option v-for="game in reviewGameOptions" :key="game">{{ game }}</option></select></label>
            <label>{{ homeCopy.rating }}<select v-model="reviewRating"><option :value="0">{{ copy('all') }}</option><option v-for="level in ratingLevels" :key="level" :value="level">{{ level }} / 5</option></select></label>
            <label>{{ homeCopy.since }}<input v-model="reviewSince" type="date"></label>
          </div>
          <p v-if="reviewNotice" class="ticket-receipt" role="status">{{ homeCopy.reviewSaved }}</p>
          <div v-if="visibleReviews.length" class="home-review-grid">
            <article v-for="review in visibleReviews" :key="review.id" class="preview-card home-review-card">
              <div class="home-review-meta"><span :aria-label="`${homeCopy.rating} ${review.rating} / 5`"><Star :size="15" aria-hidden="true" />{{ review.rating }} / 5</span><time :datetime="review.date">{{ formatDate(review.date) }}</time></div>
              <h3>{{ review.game }}</h3><p :lang="review.language">{{ review.body }}</p>
              <button type="button" class="content-button content-button-secondary" @click="showReview(review)">{{ copy('details') }}</button>
            </article>
          </div>
          <p v-else class="preview-card content-empty" role="status">{{ homeCopy.empty }}</p>
        </div>
      </div>
      <dialog ref="reviewDialog" class="preview-story-dialog" aria-labelledby="preview-review-title" @click.self="reviewDialog?.close()">
        <section v-if="activeReview" class="story-dialog-copy">
          <h2 id="preview-review-title">{{ activeReview.game }}</h2>
          <p>{{ homeCopy.examples }}</p>
          <div class="home-review-meta"><span>{{ homeCopy.rating }} {{ activeReview.rating }} / 5</span><time :datetime="activeReview.date">{{ formatDate(activeReview.date) }}</time></div>
          <p :lang="activeReview.language">{{ activeReview.body }}</p>
          <form method="dialog"><button class="content-button content-button-secondary">{{ copy('close') }}</button></form>
        </section>
        <form v-else class="story-dialog-copy home-review-form content-search" novalidate @submit.prevent="submitReview">
          <h2 id="preview-review-title">{{ homeCopy.write }}</h2><p>{{ homeCopy.examples }}</p>
          <label>{{ copy('games') }}<select v-model="draftGame"><option v-for="game in reviewGameOptions" :key="game">{{ game }}</option></select></label>
          <label>{{ homeCopy.rating }}<select v-model="draftRating"><option v-for="level in ratingLevels" :key="level" :value="level">{{ level }} / 5</option></select></label>
          <label>{{ homeCopy.reviewText }}<textarea v-model.trim="draftBody" maxlength="300" rows="4" :aria-invalid="draftError" :aria-describedby="draftError ? 'preview-review-error' : undefined" /></label>
          <p v-if="draftError" id="preview-review-error" role="alert">{{ homeCopy.reviewError }}</p>
          <div class="preview-actions"><button type="submit" class="content-button">{{ copy('save') }}</button><button type="button" class="content-button content-button-secondary" @click="reviewDialog?.close()">{{ copy('close') }}</button></div>
        </form>
      </dialog>
    </section>

    <section class="preview-home-band" aria-labelledby="home-faq-label">
      <header class="home-band-header">
        <div><HelpCircle :size="20" aria-hidden="true" /><h2 id="home-faq-label">{{ localized('common.faq', 'คำถามที่พบบ่อย') }}</h2></div>
        <LocaleLink to="/preview/help/faq">{{ localized('common.faq', 'ดู FAQ') }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
      </header>
      <div class="faq-list">
        <details v-for="question in helpQuestions.slice(0, 3)" :key="question.id" class="preview-card preview-faq" lang="th">
          <summary>{{ question.title }}</summary><p>{{ question.answer }}</p>
        </details>
      </div>
    </section>
  </div>

  <div v-else-if="section === 'stories'" class="content-view">
    <header class="content-hero">
      <div><span class="content-hero-icon"><CalendarDays aria-hidden="true" :size="22" /></span><h1>{{ name }}</h1><p>{{ contents[storyView.intro] }}</p></div>
      <span class="content-badge">{{ locale === 'th' ? 'เนื้อหาตัวอย่าง' : copy('sample') }}</span>
    </header>
    <div class="content-search">
      <label>
        <span>{{ localized('common.search', 'ค้นหาใน' + name) }}</span>
        <span class="content-search-field"><Search aria-hidden="true" :size="17" /><input v-model="query" type="search" :placeholder="localized('common.search', 'ค้นตามชื่อหรือหัวข้อ')"></span>
      </label>
      <label v-if="page === 'calendar'">
        <span>{{ localized('common.events', 'รอบกิจกรรม') }}</span>
        <select v-model="day"><option v-for="entry in days" :key="entry.date" :value="entry.date">{{ locale === 'th' ? entry.label : formatDate(entry.date) }}</option></select>
      </label>
    </div>
    <div v-if="page === 'calendar'" class="calendar-strip" :aria-label="name">
      <button v-for="entry in days" :key="entry.date" type="button" :aria-pressed="day === entry.date" @click="day = entry.date">
        <strong>{{ entry.number }}</strong><span>{{ locale === 'th' ? entry.label : formatDate(entry.date) }}</span>
      </button>
    </div>
    <div v-if="visibleStories.length" class="story-grid">
      <article v-for="(story, index) in visibleStories" :key="story.id" class="preview-card preview-tile story-card">
        <div class="tile-media">
          <img :src="story.image" alt="" width="640" height="360" loading="lazy">
          <small class="tile-asset-label">{{ assetLabel }}</small>
        </div>
        <div class="preview-tile-copy">
          <div class="story-meta">
            <template v-if="story.day"><CalendarDays aria-hidden="true" :size="15" /><time :datetime="story.day">{{ formatDate(story.day) }} · {{ story.hour }}</time></template>
            <template v-else><Clock3 aria-hidden="true" :size="15" /><span>{{ formatReadingTime(story.readingTime) }}</span></template>
          </div>
          <h2 lang="th">{{ story.title }}</h2><p lang="th">{{ story.summary }}</p>
          <button type="button" class="content-button content-button-secondary" @click="showStory(story)">
            {{ index === 0 ? localized('content.014', 'อ่านรายละเอียด') : localized('common.details', 'ดูรายละเอียด') }} <ArrowRight :size="16" aria-hidden="true" />
          </button>
        </div>
      </article>
    </div>
    <p v-else role="status" class="preview-card content-empty">
      {{ localized('help.noResults', 'ไม่พบรายการจากคำค้นนี้') }}
      <button type="button" class="content-button content-button-secondary" @click="query = ''">{{ localized('common.gameAccountResetFilters', 'ล้างคำค้น') }}</button>
    </p>
    <dialog ref="dialog" class="preview-story-dialog" aria-labelledby="preview-story-title" @click.self="dialog?.close()">
      <template v-if="selected">
        <div class="tile-media">
          <img :src="selected.image" alt="" width="640" height="360">
          <small class="tile-asset-label">{{ assetLabel }}</small>
        </div>
        <div class="story-dialog-copy">
          <h2 id="preview-story-title" lang="th">{{ selected.title }}</h2>
          <p v-for="paragraph in selected.body" :key="paragraph" lang="th">{{ paragraph }}</p>
          <form method="dialog"><button class="content-button content-button-secondary">{{ localized('common.close', 'ปิดรายละเอียด') }}</button></form>
        </div>
      </template>
    </dialog>
  </div>

  <div v-else class="content-view">
    <header class="content-hero">
      <div>
        <span class="content-hero-icon"><component :is="policy ? ShieldCheck : HelpCircle" aria-hidden="true" :size="22" /></span>
        <h1>{{ policy ? pageLabel('help', page, policy.title) : (page === 'contact' ? pageLabel('help', 'contact', 'ติดต่อเรา') : localized('help.001', 'ศูนย์ช่วยเหลือและคำถามที่พบบ่อย')) }}</h1>
        <p>{{ policyIntro ?? localized('storefront.032', 'ค้นคู่มือเติมเกม ตรวจรายการ หรือทดลองติดต่อฝ่ายช่วยเหลือ') }}</p>
      </div>
      <span v-if="policy" class="content-badge">{{ locale === 'th' ? 'ข้อมูลตัวอย่าง' : copy('sample') }}</span>
    </header>
    <div v-if="policy" class="help-grid">
      <article class="preview-card policy-body" lang="th">
        <section v-for="segment in policy.sections" :key="segment.title">
          <h2>{{ segment.title }}</h2><p>{{ segment.text }}</p>
        </section>
      </article>
      <aside class="preview-card help-shortcuts">
        <h2>{{ localized('common.pages', 'อ่านเพิ่มเติม') }}</h2>
        <LocaleLink v-for="item in Object.entries(previewPolicies).filter(([slug]) => slug !== page)" :key="item[0]" :to="'/preview/help/' + item[0]">{{ pageLabel('help', item[0], item[1].title) }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
        <LocaleLink to="/preview/help/support">{{ localized('help.002', 'เปิดศูนย์ช่วยเหลือ') }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
      </aside>
    </div>
    <div v-else class="help-grid">
      <section class="help-results">
        <div class="content-search">
          <label>
            <span>{{ localized('help.search', 'ค้นหาคำถามหรือคู่มือ') }}</span>
            <span class="content-search-field"><Search aria-hidden="true" :size="17" /><input v-model="query" type="search" :placeholder="localized('help.search', 'เช่น UID หรือคืนเงิน')"></span>
          </label>
        </div>
        <div class="topic-filters">
          <button v-for="item in supportCategories" :key="item.id" type="button" :aria-pressed="category === item.id" @click="category = item.id">{{ localized(item.key, item.label) }}</button>
        </div>
        <div v-if="visibleQuestions.length" class="faq-list">
          <details v-for="question in visibleQuestions" :key="question.id" class="preview-card preview-faq" lang="th">
            <summary>{{ question.title }}</summary><p>{{ question.answer }}</p>
          </details>
        </div>
        <p v-else class="preview-card content-empty" role="status">{{ localized('help.noResults', 'ไม่พบคำตอบที่ตรงกับคำค้น') }}</p>
      </section>
      <aside v-if="page === 'faq'" class="preview-card help-shortcuts">
        <span class="content-hero-icon content-hero-icon--light"><MessageSquare :size="22" aria-hidden="true" /></span>
        <h2>{{ localized('help.007', 'ยังหาคำตอบไม่เจอ?') }}</h2><p>{{ localized('supportDesk.001', 'ส่งหัวข้อและอาการที่พบเพื่อทดลองขั้นตอนขอความช่วยเหลือ') }}</p>
        <LocaleLink to="/preview/help/contact">{{ localized('help.007', 'ติดต่อฝ่ายช่วยเหลือ') }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
        <LocaleLink to="/preview/customer/orders">{{ localized('common.account', 'ตรวจรายการของฉัน') }} <ArrowRight :size="15" aria-hidden="true" /></LocaleLink>
      </aside>
      <form v-else class="preview-card help-ticket" novalidate @submit.prevent="submitSupportRequest">
        <span class="content-hero-icon content-hero-icon--light"><Ticket :size="22" aria-hidden="true" /></span>
        <h2>{{ localized('supportDesk.008', 'เปิดคำร้องตัวอย่าง') }}</h2>
        <label>{{ localized('ui.category', 'ประเภทคำถาม') }}
          <select v-model="issueType">
            <option value="packages">{{ localized('storefront.014', 'การเลือกแพ็กเกจ') }}</option>
            <option value="orders">{{ localized('supportDesk.019', 'สถานะออเดอร์') }}</option>
            <option value="accounts">{{ localized('common.account', 'บัญชีผู้ใช้') }}</option>
          </select>
        </label>
        <label>{{ localized('supportDesk.002', 'หัวข้อคำร้องจำลอง') }}
          <input v-model.trim="subject" minlength="4" maxlength="80" required :placeholder="contents.subjectPlaceholder" :aria-invalid="subjectError || undefined" :aria-describedby="subjectError ? 'preview-support-subject-error' : undefined" @input="subjectError = false">
        </label>
        <p v-if="subjectError" id="preview-support-subject-error" role="alert">{{ contents.subjectLength }}</p>
        <label>{{ localized('supportDesk.007', 'รายละเอียด') }} <textarea v-model.trim="description" maxlength="500" rows="3" :placeholder="contents.detailsPlaceholder" /></label>
        <button class="content-button" type="submit">{{ contents.submit }}</button>
        <p v-if="submitted" class="ticket-receipt" role="status">{{ contents.submitted }} · {{ submitted }}</p>
      </form>
    </div>
  </div>
</template>

<style scoped>
.preview-overview, .content-view { display: grid; min-inline-size: 0; gap: clamp(1rem, 2.8vw, 1.75rem); }
.content-button { background: #175edb; color: #fff; border: 1px solid #175edb; }
.tile-asset-label {
  z-index: 1; position: absolute; inset-inline-end: .4rem; inset-block-end: .4rem; max-inline-size: calc(100% - .8rem); padding: .2rem .45rem;
  border-radius: .34rem; background: #07182f; color: #fff; font-size: .68rem; font-weight: 700;
}
#preview-markets, #preview-reviews { scroll-margin-block-start: 6rem; }
.preview-home-band { display: grid; min-inline-size: 0; gap: .65rem; }
.home-band-header, .home-band-header > div, .home-band-header > a, .story-meta { display: flex; align-items: center; gap: .45rem; }
.home-band-header { flex-wrap: wrap; justify-content: space-between; }
.home-band-header h2 { margin: 0; font-size: clamp(1rem, 2.35vw, 1.35rem); }
.home-band-header svg, .story-meta svg { flex: none; color: var(--pv-electric, #1e88ff); }
.home-band-header a { font-size: .85rem; font-weight: 650; }
.preview-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .65rem; }
.preview-tile { display: grid; align-content: start; overflow: hidden; min-inline-size: 0; padding: 0; }
.tile-media { position: relative; min-inline-size: 0; overflow: hidden; }
.tile-media img { display: block; inline-size: 100%; block-size: auto; aspect-ratio: 16/9; object-fit: cover; }
.preview-tile-copy { display: grid; min-inline-size: 0; gap: .35rem; padding: .7rem; overflow-wrap: anywhere; }
.preview-tile-copy small, .story-meta, .story-card p, .policy-body p, .help-shortcuts p, .preview-faq p { color: var(--secondary, #4a607f); }
.home-editorial-shortcuts a { min-inline-size: 0; min-block-size: 3.25rem; display: grid; justify-items: center; align-content: center; gap: .35rem; padding: .4rem .25rem; text-align: center; overflow-wrap: anywhere; }
.home-editorial-shortcuts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .55rem; }
.home-editorial-shortcuts a { font-weight: 650; }
.home-editorial-shortcuts a > svg, .home-rating-average > svg, .home-review-meta svg { flex: none; color: var(--pv-electric, #1e88ff); }
.home-reviews-layout { display: grid; grid-template-columns: minmax(9.5rem, 1fr) minmax(0, 3fr); gap: .65rem; align-items: start; }
.home-rating-summary, .home-review-results, .home-review-card { display: grid; min-inline-size: 0; gap: .42rem; }
.home-rating-summary p, .home-review-card p { margin: 0; color: var(--secondary); }
.home-rating-average { display: flex; align-items: center; gap: .35rem; font-size: 1.35rem; }
.home-rating-row { display: grid; grid-template-columns: 1.15rem minmax(0,1fr) 1.2rem; align-items: center; gap: .3rem; }
.home-rating-row meter { inline-size: 100%; accent-color: var(--pv-electric, #1e88ff); }
.home-review-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: .5rem; }
.home-review-card h3 { margin: 0; font-size: .94rem; }
.home-review-card p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.home-review-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .3rem; color: var(--secondary); font-size: .85rem; }
.home-review-meta span { display: inline-flex; align-items: center; gap: .2rem; }
.home-review-filters label { flex: 1 1 7.6rem; }
.home-review-form label { inline-size: 100%; }
.home-review-form textarea { inline-size: 100%; min-inline-size: 0; padding: .5rem .65rem; border: 1px solid var(--border); border-radius: .5rem; background: var(--surface); color: var(--ink); resize: vertical; }
.home-review-form [role='alert'] { color: var(--danger, #bc2738); }
.content-hero { display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: .7rem; padding: clamp(1rem, 2.5vw, 1.6rem); border-radius: .85rem; background: #132b53; color: #fff; }
.content-hero > div { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: .25rem .65rem; }
.content-hero h1 { margin: 0; font-size: clamp(1.35rem, 3.25vw, 2rem); line-height: 1.2; color: inherit; }
.content-hero p { margin: 0; grid-column: 2; color: #d1e3ff; }
.content-hero-icon { display: grid; place-items: center; inline-size: 2.3rem; block-size: 2.3rem; border-radius: .62rem; background: #25467a; color: #cbe9ff; }
.content-hero-icon--light { background: color-mix(in srgb, var(--pv-electric) 15%, var(--surface)); color: var(--pv-electric); }
.content-badge { padding: .26rem .5rem; border: 1px solid #7291bb; border-radius: .4rem; font-size: .72rem; font-weight: 650; }
.content-search { display: flex; flex-wrap: wrap; align-items: end; gap: .55rem; }
.content-search label, .help-ticket label { display: grid; min-inline-size: 0; gap: .3rem; font-size: .85rem; font-weight: 650; }
.content-search label:first-child { flex: 1 1 15rem; }
.content-search input, .content-search select, .help-ticket :is(input, textarea, select) { min-inline-size: 0; inline-size: 100%; min-block-size: 2.5rem; padding: .5rem .6rem; border: 1px solid var(--border); border-radius: .5rem; background: var(--surface); color: var(--ink); }
.content-search-field { position: relative; }
.content-search-field svg { position: absolute; inset-inline-start: .65rem; inset-block-start: .7rem; color: var(--secondary); pointer-events: none; }
.content-search-field input { padding-inline-start: 2.15rem; }
.calendar-strip, .topic-filters { display: flex; flex-wrap: wrap; gap: .45rem; }
.calendar-strip button, .topic-filters button { min-block-size: 2.4rem; border: 1px solid var(--border); border-radius: .5rem; color: var(--ink); background: var(--surface); cursor: pointer; }
.calendar-strip button { display: flex; align-items: center; gap: .5rem; padding: .35rem .6rem; }
.calendar-strip strong { font-size: 1.2rem; }
.topic-filters button { padding: .35rem .65rem; }
.calendar-strip [aria-pressed='true'], .topic-filters [aria-pressed='true'] { background: #175edb; border-color: #175edb; color: #fff; }
.story-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; }
.story-card .preview-tile-copy { padding: .85rem; }
.story-card .tile-media img { aspect-ratio: 2; }
.story-card h2, .help-shortcuts h2, .help-ticket h2, .policy-body h2 { margin: 0; font-size: 1.05rem; }
.story-card p, .policy-body p, .help-shortcuts p { margin: 0; }
.story-meta { font-size: .8rem; }
.content-button { display: inline-flex; align-items: center; justify-content: center; justify-self: start; gap: .4rem; min-block-size: 2.5rem; padding: .5rem .75rem; border-radius: .5rem; font-weight: 750; cursor: pointer; }
.content-button-secondary { color: var(--ink); background: var(--surface); border-color: var(--border); }
.story-card .content-button { margin-block-start: .2rem; }
.content-empty { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .5rem; margin: 0; }
.help-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: .8rem; align-items: start; }
.help-results, .policy-body, .help-shortcuts, .help-ticket { display: grid; min-inline-size: 0; gap: .7rem; }
.policy-body > section { display: grid; gap: .35rem; padding: .25rem 0 .65rem; }
.policy-body > section + section { border-block-start: 1px solid var(--border); padding-block-start: .75rem; }
.help-shortcuts > a { display: flex; align-items: center; justify-content: space-between; gap: .4rem; border-block-start: 1px solid var(--border); padding-block-start: .6rem; font-weight: 650; }
.faq-list { display: grid; gap: .5rem; }
.preview-faq { margin: 0; padding: .65rem .8rem; }
.preview-faq summary { cursor: pointer; font-weight: 700; padding-block: .12rem; }
.preview-faq p { margin: .45rem 0 .05rem; }
.ticket-receipt { margin: 0; padding: .6rem; border-radius: .48rem; background: color-mix(in srgb, #15a675 13%, var(--surface)); overflow-wrap: anywhere; }
.preview-story-dialog { inline-size: min(92vw, 36rem); max-block-size: 90dvh; border: 1px solid var(--border); border-radius: .82rem; background: var(--surface); color: var(--ink); padding: 0; }
.preview-story-dialog::backdrop { background: #06132cbb; }
.preview-story-dialog img { aspect-ratio: 2.15; }
.story-dialog-copy { display: grid; gap: .65rem; padding: 1rem; }
.story-dialog-copy :is(h2, p) { margin: 0; }
:dir(rtl) :is(.preview-actions, .home-band-header, .content-button, .help-shortcuts) .lucide-arrow-right { transform: scaleX(-1); }
@media (max-width: 760px) {
  .preview-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 620px) {
  .help-grid { grid-template-columns: minmax(0, 1fr); }
  .home-reviews-layout { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 440px) {
  .home-editorial-shortcuts, .home-review-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .story-grid { grid-template-columns: minmax(0, 1fr); }
  .content-search label { flex-basis: 100%; }
  .home-review-filters label { flex-basis: 46%; }
  .preview-tiles { gap: .42rem; }
  .preview-tile-copy { padding: .55rem; }
}
</style>
