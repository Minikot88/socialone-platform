<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown, ArrowUpRight, Check, ChevronRight, Crown, Layers3, ListChecks, Search, Sparkles, Tag } from 'lucide-vue-next'
import {
  safeWorkspaceDestination, workspaceCategories, workspacePlatforms,
  type WorkspacePlan, type WorkspacePlatform,
} from '../../memberships/services/membership-workspace'
import '../../../components/membership-workspace.css'

const props = defineProps<{
  initialPlatform?: string
  initialPlan?: string
  mode?: 'catalog' | 'details' | 'compare'
  preview?: boolean
}>()

const labels = {
  th: {
    title: 'บริการแพลตฟอร์ม', accent: 'และสมาชิกดิจิทัล',
    intro: 'สำรวจแพ็กเกจสตรีมมิง เครื่องมือทำงาน และบริการ AI พร้อมเทียบระยะเวลาและคุณสมบัติ',
    shortcuts: 'แพ็กเกจแนะนำ', platform: 'เลือกแอปหรือแพลตฟอร์ม', platformIntro: 'ค้นหาตามชื่อหรือหมวดบริการ',
    platformSearch: 'ค้นหาแพลตฟอร์ม', all: 'ทั้งหมด', plans: 'เลือกแพ็กเกจ', planIntro: 'เปรียบเทียบระยะเวลาและคุณสมบัติ',
    searchPlan: 'ค้นหาแพ็กเกจ', noPlatforms: 'ไม่พบแพลตฟอร์มที่ตรงกับตัวกรอง', noPlans: 'ไม่พบแพ็กเกจที่ตรงกับคำค้น',
    selectPlatform: 'เลือกแพลตฟอร์มเพื่อดูแพ็กเกจ', choosePlan: 'เลือกแพ็กเกจเพื่อดูรายละเอียด',
    sample: 'ข้อมูลตัวอย่าง', price: 'ราคาตัวอย่าง', regularPrice: 'ราคาอ้างอิงตัวอย่าง', discount: 'ส่วนลดตัวอย่าง',
    summary: 'สรุปแพ็กเกจ', summaryIntro: 'ตรวจรายละเอียดก่อนเปิดเว็บผู้ให้บริการ',
    official: 'ดูที่เว็บไซต์ผู้ให้บริการ', unavailable: 'ยังไม่มีลิงก์ผู้ให้บริการที่ตรวจสอบแล้ว',
    disclosure: 'แพ็กเกจและราคานี้ใช้สำหรับทดลองเปรียบเทียบ ตรวจราคาและเงื่อนไขจริงบนเว็บไซต์ผู้ให้บริการ',
    viewPlans: 'ไปที่แพ็กเกจ', viewSummary: 'ไปที่สรุปแพ็กเกจ', compare: 'เปรียบเทียบ', remove: 'นำออกจากการเปรียบเทียบ',
    clear: 'ล้างรายการ', comparison: 'เปรียบเทียบแพ็กเกจตัวอย่าง', limit: 'เปรียบเทียบได้สูงสุด 3 แพ็กเกจ',
    offer: 'แพ็กเกจ', duration: 'ระยะเวลา', feature: 'คุณสมบัติ', emptyComparison: 'เลือกเปรียบเทียบในรายการแพ็กเกจเพื่อเริ่มดูข้อแตกต่าง',
  },
  en: {
    title: 'Platforms', accent: '& digital memberships',
    intro: 'Explore streaming, productivity and AI plans. Compare their terms and features before visiting the provider.',
    shortcuts: 'Featured plans', platform: 'Choose a platform', platformIntro: 'Search by name or service category',
    platformSearch: 'Search platforms', all: 'All', plans: 'Choose a plan', planIntro: 'Compare plan terms and features',
    searchPlan: 'Search plans', noPlatforms: 'No platforms match these filters.', noPlans: 'No plans match this search.',
    selectPlatform: 'Choose a platform to view its plans.', choosePlan: 'Choose a plan to see its details.',
    sample: 'Sample data', price: 'Sample price', regularPrice: 'Sample reference price', discount: 'Sample discount',
    summary: 'Plan summary', summaryIntro: 'Review the details before visiting the provider',
    official: 'Visit the provider’s website', unavailable: 'No verified provider link is available',
    disclosure: 'Plans and prices are for comparison practice. Check the provider’s site for actual prices and terms.',
    viewPlans: 'Go to plans', viewSummary: 'Go to plan summary', compare: 'Compare', remove: 'Remove from comparison',
    clear: 'Clear selections', comparison: 'Compare sample plans', limit: 'Compare up to 3 plans',
    offer: 'Plan', duration: 'Duration', feature: 'Features', emptyComparison: 'Choose Compare on a plan to start comparing.',
  },
  ar: {
    title: 'المنصات', accent: 'والعضويات الرقمية',
    intro: 'استكشف خطط البث والإنتاجية والذكاء الاصطناعي وقارن المدة والمزايا قبل زيارة موقع المزود.',
    shortcuts: 'الخطط المميزة', platform: 'اختر منصة', platformIntro: 'ابحث بالاسم أو فئة الخدمة',
    platformSearch: 'البحث عن منصات', all: 'الكل', plans: 'اختر خطة', planIntro: 'قارن مدة الخطط ومزاياها',
    searchPlan: 'البحث عن الخطط', noPlatforms: 'لا توجد منصات تطابق هذه الفلاتر.', noPlans: 'لا توجد خطط تطابق هذا البحث.',
    selectPlatform: 'اختر منصة لعرض خططها.', choosePlan: 'اختر خطة لعرض تفاصيلها.',
    sample: 'بيانات توضيحية', price: 'سعر توضيحي', regularPrice: 'سعر مرجعي توضيحي', discount: 'خصم توضيحي',
    summary: 'ملخص الخطة', summaryIntro: 'راجع التفاصيل قبل زيارة موقع المزود',
    official: 'زيارة موقع المزود', unavailable: 'لا يتوفر رابط مؤكد للمزود',
    disclosure: 'الخطط والأسعار أمثلة للمقارنة. راجع موقع المزود لمعرفة الأسعار والشروط الفعلية.',
    viewPlans: 'انتقل إلى الخطط', viewSummary: 'انتقل إلى ملخص الخطة', compare: 'قارن', remove: 'أزل من المقارنة',
    clear: 'امسح الاختيارات', comparison: 'قارن الخطط التوضيحية', limit: 'يمكنك مقارنة ما يصل إلى 3 خطط',
    offer: 'الخطة', duration: 'المدة', feature: 'المزايا', emptyComparison: 'اختر قارن بجانب إحدى الخطط لبدء المقارنة.',
  },
} as const

const { locale } = useI18n()
const copy = computed(() => locale.value === 'th' ? labels.th : locale.value === 'ar' ? labels.ar : labels.en)
const language = computed(() => locale.value === 'th' ? 'th' : 'en')
const instanceId = useId()
const titleId = `${instanceId}-title`
const platformHeading = `${instanceId}-platforms`
const plansHeading = `${instanceId}-plans`
const summaryHeading = `${instanceId}-summary`
const comparisonHeading = `${instanceId}-comparison`
const currency = computed(() => new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'THB' }))
const percent = computed(() => new Intl.NumberFormat(locale.value, { style: 'percent', maximumFractionDigits: 0 }))

function startingPlatform() {
  return workspacePlatforms.find(platform => platform.id === props.initialPlatform)
    ?? workspacePlatforms.find(platform => platform.plans.some(plan => plan.id === props.initialPlan))
    ?? workspacePlatforms[0]
}

function firstPlan(platform: WorkspacePlatform | undefined) {
  return platform?.plans.find(plan => plan.id === props.initialPlan) ?? platform?.plans[0]
}

const firstPlatform = startingPlatform()
const platformId = ref(firstPlatform?.id)
const planId = ref(firstPlan(firstPlatform)?.id)
const platformQuery = ref('')
const planQuery = ref('')
const categoryId = ref('all')
const comparison = ref<{ platform: WorkspacePlatform; plan: WorkspacePlan }[]>([])
const brokenLogos = ref<string[]>([])

function matches(query: string, values: readonly string[]) {
  const normalized = query.trim().toLocaleLowerCase(locale.value)
  return values.some(value => value.toLocaleLowerCase(locale.value).includes(normalized))
}

const categoryName = (id: string) => workspaceCategories.find(category => category.id === id)?.label[language.value] ?? ''
const platformResults = computed(() => workspacePlatforms.filter(platform =>
  (categoryId.value === 'all' || platform.category === categoryId.value)
  && matches(platformQuery.value, [platform.name, categoryName(platform.category)]),
))
const platform = computed(() => workspacePlatforms.find(item => item.id === platformId.value))
const planResults = computed(() => (platform.value?.plans ?? []).filter(plan =>
  matches(planQuery.value, [plan.title, plan.duration[language.value], plan.feature[language.value]]),
))
const currentPlan = computed(() => planResults.value.find(plan => plan.id === planId.value))
const officialLink = computed(() => currentPlan.value
  ? safeWorkspaceDestination(currentPlan.value.destination ?? platform.value?.destination)
  : undefined,
)
const referencePrice = computed(() => currentPlan.value && hasDiscount(currentPlan.value) ? currentPlan.value.regularPrice : undefined)
const savings = computed(() => referencePrice.value !== undefined && currentPlan.value
  ? referencePrice.value - currentPlan.value.price
  : undefined,
)
const featured = computed(() => workspacePlatforms
  .filter(item => ['hbo-max', 'netflix', 'youtube', 'chatgpt'].includes(item.id) && item.plans.length)
  .slice(0, 4),
)

watch(platformResults, results => {
  if (!results.some(item => item.id === platformId.value)) choosePlatform(results[0])
})
watch(planResults, results => {
  if (!results.some(item => item.id === planId.value)) planId.value = results[0]?.id
})
watch(() => [props.initialPlatform, props.initialPlan], () => {
  categoryId.value = 'all'
  platformQuery.value = ''
  choosePlatform(startingPlatform(), props.initialPlan)
})

async function focusMode() {
  const id = props.mode === 'details' ? summaryHeading : props.mode === 'compare' ? comparisonHeading : undefined
  if (!id) return
  await nextTick()
  const heading = document.getElementById(id)
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView?.({ block: 'start' })
}

onMounted(focusMode)
watch(() => props.mode, focusMode, { flush: 'post' })

function choosePlatform(next: WorkspacePlatform | undefined, requestedPlan?: string) {
  platformId.value = next?.id
  planQuery.value = ''
  planId.value = (next?.plans.find(item => item.id === requestedPlan) ?? next?.plans[0])?.id
}

function chooseFeatured(item: WorkspacePlatform) {
  categoryId.value = 'all'
  platformQuery.value = ''
  choosePlatform(item)
}

function hasDiscount(plan: WorkspacePlan) {
  return typeof plan.regularPrice === 'number' && plan.regularPrice > plan.price
}

function isCompared(item: WorkspacePlatform, plan: WorkspacePlan) {
  return comparison.value.some(entry => entry.platform.id === item.id && entry.plan.id === plan.id)
}

function toggleComparison(item: WorkspacePlatform | undefined, plan: WorkspacePlan) {
  if (!item) return
  if (isCompared(item, plan)) {
    comparison.value = comparison.value.filter(entry => entry.platform.id !== item.id || entry.plan.id !== plan.id)
  } else if (comparison.value.length < 3) {
    comparison.value = [...comparison.value, { platform: item, plan }]
  }
}

function mark(platform: WorkspacePlatform) {
  return platform.logo && !brokenLogos.value.includes(platform.id) ? platform.logo : undefined
}

function logBroken(platform: WorkspacePlatform) {
  if (!brokenLogos.value.includes(platform.id)) brokenLogos.value = [...brokenLogos.value, platform.id]
}

function initialMark(platform: WorkspacePlatform) {
  return platform.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
}
</script>

<template>
  <section class="membership-workspace" data-membership-workspace :data-membership-preview="preview || undefined" :aria-labelledby="titleId">
    <header class="mw-hero">
      <div class="mw-hero-copy">
        <h1 :id="titleId"><Crown aria-hidden="true" /><span>{{ copy.title }} <strong>{{ copy.accent }}</strong></span></h1>
        <p>{{ copy.intro }}</p>
        <p class="mw-sample"><Tag aria-hidden="true" />{{ copy.sample }}</p>
      </div>
      <div v-if="featured.length" class="mw-hero-art" aria-hidden="true">
        <span class="mw-hero-brand">S</span>
        <span v-for="item in featured" :key="item.id" class="mw-brandmark" :data-mw-brand="item.id">
          <img v-if="mark(item)" :src="mark(item)" alt="" width="44" height="44" @error="logBroken(item)">
          <span v-else>{{ initialMark(item) }}</span>
        </span>
      </div>
    </header>

    <div v-if="featured.length" class="mw-featured">
      <h2><Sparkles aria-hidden="true" />{{ copy.shortcuts }}</h2>
      <ul>
        <li v-for="item in featured" :key="item.id">
          <button type="button" :aria-controls="plansHeading" @click="chooseFeatured(item)">
            <span class="mw-brandmark" :data-mw-brand="item.id" aria-hidden="true">
              <img v-if="mark(item)" :src="mark(item)" alt="" width="32" height="32" @error="logBroken(item)">
              <span v-else>{{ initialMark(item) }}</span>
            </span>
            <span><strong dir="auto">{{ item.name }}</strong><small dir="auto">{{ item.plans[0]?.title }}</small></span>
          </button>
        </li>
      </ul>
    </div>

    <div class="mw-columns">
      <section class="mw-panel mw-platform-panel" :aria-labelledby="platformHeading">
        <header class="mw-panel-head">
          <span class="mw-panel-icon"><Layers3 aria-hidden="true" /></span>
          <div><h2 :id="platformHeading">{{ copy.platform }}</h2><p>{{ copy.platformIntro }}</p></div>
        </header>
        <label class="mw-search">
          <span class="sr-only">{{ copy.platformSearch }}</span>
          <Search aria-hidden="true" />
          <input v-model="platformQuery" type="search" :placeholder="copy.platformSearch" data-membership-search="platform">
        </label>
        <div class="mw-categories" role="group" :aria-label="copy.platformIntro">
          <button type="button" data-membership-category="all" :aria-pressed="categoryId === 'all'" @click="categoryId = 'all'">{{ copy.all }}</button>
          <button v-for="category in workspaceCategories" :key="category.id" type="button"
            :data-membership-category="category.id" :aria-pressed="categoryId === category.id" @click="categoryId = category.id">
            {{ category.label[language] }}
          </button>
        </div>
        <ul v-if="platformResults.length" class="mw-platform-list">
          <li v-for="item in platformResults" :key="item.id">
            <button type="button" :data-membership-platform="item.id" :aria-pressed="platformId === item.id"
              :aria-controls="plansHeading" @click="choosePlatform(item)">
              <span class="mw-brandmark" :data-mw-brand="item.id" aria-hidden="true">
                <img v-if="mark(item)" :src="mark(item)" alt="" width="38" height="38" @error="logBroken(item)">
                <span v-else>{{ initialMark(item) }}</span>
              </span>
              <span class="mw-platform-name"><strong dir="auto">{{ item.name }}</strong><small>{{ categoryName(item.category) }}</small></span>
              <Check v-if="platformId === item.id" class="mw-row-check" aria-hidden="true" />
              <ChevronRight v-else class="mw-chevron" aria-hidden="true" />
            </button>
          </li>
        </ul>
        <p v-else class="mw-empty" role="status">{{ copy.noPlatforms }}</p>
        <a v-if="platform" class="mw-jump" :href="`#${plansHeading}`">{{ copy.viewPlans }} <ArrowDown aria-hidden="true" /></a>
      </section>

      <section class="mw-panel mw-plan-panel" :aria-labelledby="plansHeading">
        <header class="mw-panel-head">
          <span class="mw-panel-icon"><ListChecks aria-hidden="true" /></span>
          <div><h2 :id="plansHeading" tabindex="-1">{{ copy.plans }}</h2><p>{{ copy.planIntro }}<template v-if="platform"> · <bdi>{{ platform.name }}</bdi></template></p></div>
        </header>
        <label class="mw-search">
          <span class="sr-only">{{ copy.searchPlan }}</span>
          <Search aria-hidden="true" />
          <input v-model="planQuery" type="search" :placeholder="copy.searchPlan" :disabled="!platform" data-membership-search="plan">
        </label>
        <ul v-if="platform && planResults.length" class="mw-plan-list">
          <li v-for="plan in planResults" :key="plan.id" :class="{ 'mw-plan-card--selected': planId === plan.id }">
            <button class="mw-plan-pick" type="button" :data-membership-plan="plan.id" :aria-pressed="planId === plan.id" @click="planId = plan.id">
              <span class="mw-brandmark mw-plan-logo" :data-mw-brand="platform.id" aria-hidden="true">
                <img v-if="mark(platform)" :src="mark(platform)" alt="" width="52" height="52" @error="logBroken(platform)">
                <span v-else>{{ initialMark(platform) }}</span>
              </span>
              <span class="mw-plan-copy">
                <strong dir="auto">{{ plan.title }}</strong>
                <small>{{ plan.duration[language] }} · {{ plan.feature[language] }}</small>
              </span>
              <span class="mw-price">
                <small>{{ copy.price }}</small>
                <strong><bdi>{{ currency.format(plan.price) }}</bdi></strong>
              </span>
              <span class="mw-selection-dot" aria-hidden="true"><Check v-if="planId === plan.id" /></span>
            </button>
            <button type="button" class="mw-compare-action" :data-membership-compare="plan.id"
              :aria-pressed="isCompared(platform, plan)" :aria-label="`${copy.compare} ${plan.title}`"
              :disabled="comparison.length >= 3 && !isCompared(platform, plan)" @click="toggleComparison(platform, plan)">
              {{ isCompared(platform, plan) ? copy.remove : copy.compare }}
            </button>
          </li>
        </ul>
        <p v-else class="mw-empty" role="status">{{ platform ? copy.noPlans : copy.selectPlatform }}</p>
        <a v-if="currentPlan" class="mw-jump" :href="`#${summaryHeading}`">{{ copy.viewSummary }} <ArrowDown aria-hidden="true" /></a>
        <a v-if="comparison.length" class="mw-compare-jump" :href="`#${comparisonHeading}`">{{ copy.comparison }} ({{ comparison.length }})</a>
      </section>

      <section class="mw-panel mw-summary-panel" :aria-labelledby="summaryHeading">
        <header class="mw-panel-head">
          <span class="mw-panel-icon"><Tag aria-hidden="true" /></span>
          <div><h2 :id="summaryHeading" tabindex="-1">{{ copy.summary }}</h2><p>{{ copy.summaryIntro }}</p></div>
        </header>
        <template v-if="platform && currentPlan">
          <div class="mw-summary-plan">
            <span class="mw-brandmark" :data-mw-brand="platform.id" aria-hidden="true">
              <img v-if="mark(platform)" :src="mark(platform)" alt="" width="48" height="48" @error="logBroken(platform)">
              <span v-else>{{ initialMark(platform) }}</span>
            </span>
            <div><small dir="auto">{{ platform.name }}</small><strong dir="auto">{{ currentPlan.title }}</strong><p>{{ currentPlan.duration[language] }} · {{ currentPlan.feature[language] }}</p></div>
          </div>
          <dl class="mw-summary-prices">
            <div v-if="referencePrice !== undefined"><dt>{{ copy.regularPrice }}</dt><dd><bdi>{{ currency.format(referencePrice) }}</bdi></dd></div>
            <div v-if="savings !== undefined && referencePrice" class="mw-discount">
              <dt>{{ copy.discount }}</dt><dd><bdi>{{ currency.format(savings) }}</bdi> <bdi>({{ percent.format(savings / referencePrice) }})</bdi></dd>
            </div>
            <div class="mw-summary-total"><dt>{{ copy.price }}</dt><dd><bdi>{{ currency.format(currentPlan.price) }}</bdi></dd></div>
          </dl>
          <a v-if="officialLink" class="mw-provider" data-membership-provider :href="officialLink" target="_blank" rel="noopener noreferrer">
            <ArrowUpRight aria-hidden="true" />{{ copy.official }}
          </a>
          <button v-else type="button" class="mw-provider mw-provider--disabled" data-membership-provider disabled>{{ copy.unavailable }}</button>
          <p class="mw-disclosure">{{ copy.disclosure }}</p>
        </template>
        <p v-else class="mw-empty" role="status">{{ copy.choosePlan }}</p>
      </section>
    </div>

    <section v-if="comparison.length || mode === 'compare'" class="mw-panel mw-comparison" :aria-labelledby="comparisonHeading">
      <header><h2 :id="comparisonHeading" tabindex="-1">{{ copy.comparison }}</h2><button v-if="comparison.length" type="button" data-membership-clear @click="comparison = []">{{ copy.clear }}</button></header>
      <p v-if="comparison.length >= 3" role="status">{{ copy.limit }}</p>
      <p v-if="!comparison.length">{{ copy.emptyComparison }}</p>
      <div v-else class="mw-table-scroll" tabindex="0" role="region" :aria-labelledby="comparisonHeading">
        <table data-membership-table>
          <thead><tr><th scope="col">{{ copy.offer }}</th><th scope="col">{{ copy.duration }}</th><th scope="col">{{ copy.feature }}</th><th scope="col">{{ copy.price }}</th></tr></thead>
          <tbody>
            <tr v-for="entry in comparison" :key="`${entry.platform.id}/${entry.plan.id}`">
              <th scope="row"><bdi>{{ entry.platform.name }} · {{ entry.plan.title }}</bdi></th>
              <td>{{ entry.plan.duration[language] }}</td><td>{{ entry.plan.feature[language] }}</td><td><bdi>{{ currency.format(entry.plan.price) }}</bdi></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <slot name="directory" />
  </section>
</template>
