<script setup lang="ts">
import V49SectionHeading from "~/components/V49SectionHeading.vue"
import { ApiRequestError } from '@socialone/api-client'
import type { CustomerOrder } from '~/utils/order-history'

type Review = { id: string; rating: number; body?: string | null; created_at: string }
const { $api } = useNuxtApp()
const page = ref(1)
const pageSize = 10
const orderState = ref<'completed' | 'partially_refunded'>('completed')
const category = ref<'all' | 'social_service'>('all')
const selected = ref('')
const rating = ref<number | null>(null)
const body = ref('')
const busy = ref(false)
const drafting = ref(false)
const failure = ref('')
const submitted = ref<string[]>([])
const orderRetry = ref<HTMLButtonElement | null>(null)
const reviewRetry = ref<HTMLButtonElement | null>(null)
const orderHeading = ref<HTMLElement | null>(null)
const productHeading = ref<HTMLElement | null>(null)
const writeButton = ref<HTMLButtonElement | null>(null)
const ratingInput = ref<HTMLSelectElement | null>(null)

async function restoreFocus(target: () => HTMLElement | null) {
  await nextTick()
  if (document.activeElement === document.body) target()?.focus()
}

const orders = await useAsyncData(
  () => `review-orders:${orderState.value}:${category.value}:${page.value}`,
  async () => {
    try { return await $api.listMyOrders<{ data: CustomerOrder[]; total: number }>(`page=${page.value}&pageSize=${pageSize}&status=${orderState.value}${category.value === 'social_service' ? '&productType=social_service' : ''}`) }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const items = computed(() => orders.status.value === 'success' && !orders.error.value
  ? orders.data.value?.data.flatMap(order => order.fromCommerceOrderItemsOrderId ?? []) ?? [] : [])
const pages = computed(() => Math.max(1, Math.ceil((orders.data.value?.total ?? 0) / pageSize)))
const item = computed(() => items.value.find(row => row.id === selected.value))
const publicReviews = await useAsyncData(
  () => 'review-item:' + selected.value,
  () => selected.value
    ? $api.getJson<{ data: Review[]; total: number }>(`v1/support/reviews/order-items/${encodeURIComponent(selected.value)}?page=1&pageSize=5`)
    : Promise.resolve({ data: [], total: 0 }),
  { server: false },
)

const reviewSummary = await useAsyncData(
  () => 'review-summary:' + selected.value,
  () => selected.value && item.value
    ? $api.getJson<{ average_rating: number; review_count: number }>(`v1/support/reviews/order-items/${encodeURIComponent(selected.value)}/summary`, { cache: 'no-store' })
    : Promise.resolve(null),
  { server: false },
)
const summary = computed(() => {
  if (!item.value || reviewSummary.status.value !== 'success' || reviewSummary.error.value) return null
  const value = reviewSummary.data.value
  return value && Number.isSafeInteger(value.review_count) && value.review_count >= 0 &&
    Number.isFinite(value.average_rating) && (value.review_count === 0 ? value.average_rating === 0 : value.average_rating >= 1 && value.average_rating <= 5)
    ? value : null
})
const distribution = computed(() => {
  const result = publicReviews.data.value
  if (!item.value || publicReviews.status.value !== 'success' || publicReviews.error.value ||
      !result || !Number.isSafeInteger(result.total) || result.total <= 0 ||
      result.data.length !== result.total || !result.data.every(row => Number.isInteger(row.rating) && row.rating >= 1 && row.rating <= 5)) return null
  return [5, 4, 3, 2, 1].map(rating => result.data.filter(row => row.rating === rating).length)
})
watch(() => orders.error.value, error => { if (error) { selected.value = ''; resetDraft() } }, { flush: 'sync' })

function setCategory(value: 'all' | 'social_service') {
  if (busy.value || category.value === value) return
  choose('')
  page.value = 1
  category.value = value
}
function resetDraft() {
  drafting.value = false
  rating.value = null
  body.value = ''
  failure.value = ''
}

function choose(id: string) {
  selected.value = id
  resetDraft()
}

function changePage(next: number) {
  choose('')
  page.value = next
}

async function retryOrders() {
  await orders.refresh()
  await restoreFocus(() => orders.error.value ? orderRetry.value : orderHeading.value)
}

async function retryReviews() {
  const itemId = selected.value
  await publicReviews.refresh()
  if (selected.value === itemId) {
    await restoreFocus(() => publicReviews.error.value ? reviewRetry.value : productHeading.value)
  }
}

async function openDraft() {
  drafting.value = true
  await restoreFocus(() => ratingInput.value)
}

async function cancelDraft() {
  resetDraft()
  await restoreFocus(() => writeButton.value)
}

async function submit() {
  if (busy.value || !item.value || !rating.value || submitted.value.includes(item.value.id)) return
  const id = item.value.id
  busy.value = true
  failure.value = ''
  try {
    await $api.createProductReview({ orderItemId: id, rating: rating.value, body: body.value || undefined, imageAssetIds: [] })
    submitted.value = [...submitted.value, id]
    resetDraft()
  } catch (cause) {
    failure.value = cause instanceof ApiRequestError && cause.status === 409
      ? 'คุณรีวิวรายการนี้แล้ว'
      : 'ส่งรีวิวไม่สำเร็จ กรุณาลองอีกครั้ง'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / หน้าร้านหลัก / รีวิวลูกค้า</p>
    <V49SectionHeading title="รีวิวลูกค้า" subtitle="Customer Reviews" icon="home" />
    <header class="reviews-hero">
      <span class="reviews-heart" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8c0 5-9 12-9 12S3 13 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3z"/></svg></span>
      <div><h2>รีวิวจากลูกค้า SocialOne</h2><p>สรุปความพึงพอใจของรายการที่เลือก</p></div>
      <svg class="hero-decoration" aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M48 23c0 10-16 22-16 22S16 33 16 23a8 8 0 0 1 16-3 8 8 0 0 1 16 3z M53 20l2-5 2 5 5 2-5 2-2 5-2-5-5-2z"/></svg>
    </header>
    <div class="reviews-panel">
      <div class="review-summary">
        <div><p>คะแนนเฉลี่ย</p><strong class="average-rating">{{ summary && summary.review_count ? summary.average_rating.toFixed(1) + ' / 5' : '— / 5' }}</strong>
          <div class="rating-stars" aria-hidden="true">☆ ☆ ☆ ☆ ☆</div>
          <p>{{ summary ? (summary.review_count ? summary.review_count + ' รีวิว' : 'ยังไม่มีรีวิวจริง') : 'เลือกรายการที่ซื้อเพื่อดูคะแนน' }}</p>
        </div>
        <dl class="rating-distribution">
          <div v-for="(score, index) in [5, 4, 3, 2, 1]" :key="score"><dt>{{ score }} ดาว</dt><dd>{{ distribution ? distribution[index] : '—' }}</dd></div>
        </dl>
      </div>
      <h2 ref="orderHeading" tabindex="-1" class="review-list-heading">รีวิวจากลูกค้า</h2>
      <div class="review-filters" aria-label="ประเภทสินค้า">
        <button type="button" class="button-secondary" :aria-pressed="category === 'all'" :disabled="busy" @click="setCategory('all')">ทั้งหมด</button>
        <button type="button" class="button-secondary" disabled title="ยังไม่รองรับการกรองเกม">เติมเกม</button>
        <button type="button" class="button-secondary" :aria-pressed="category === 'social_service'" :disabled="busy" @click="setCategory('social_service')">บริการโซเชียล</button>
      </div>
      <p class="page-intro">เลือกรายการที่ซื้อเพื่อดูและเขียนรีวิว</p>
    <label v-if="orders.status.value === 'success' && !orders.error.value" class="form-field">สถานะคำสั่งซื้อ
      <select v-model="orderState" :disabled="busy" @change="changePage(1)">
        <option value="completed">ดำเนินการสำเร็จ</option>
        <option value="partially_refunded">คืนเงินบางส่วน</option>
      </select>
    </label>
    <p v-if="orders.status.value === 'pending' || orders.status.value === 'idle'" class="state-panel" role="status">กำลังโหลดรายการที่ซื้อ…</p>
    <div v-else-if="orders.error.value" :class="orders.error.value.statusCode === 401 || orders.error.value.statusCode === 403 ? 'review-access' : 'state-panel error-panel'" role="alert">
      <template v-if="orders.error.value.statusCode === 401">
        เข้าสู่ระบบเพื่อดูรายการที่ซื้อ <NuxtLink to="/auth/login">เข้าสู่ระบบ</NuxtLink>
      </template>
      <template v-else-if="orders.error.value.statusCode === 403">บัญชีนี้ไม่มีสิทธิ์ดูรายการที่ซื้อ</template>
      <template v-else>
        โหลดรายการที่ซื้อไม่สำเร็จ <button ref="orderRetry" type="button" class="button-secondary" @click="retryOrders">ลองอีกครั้ง</button>
      </template>
    </div>
    <p v-else-if="!items.length" class="state-panel empty-state">ไม่มีสินค้าที่สามารถรีวิวได้</p>
    <ul v-else class="review-items">
      <li v-for="row in items" :key="row.id">
        <button type="button" class="button-secondary" :aria-pressed="selected === row.id" :disabled="busy" @click="choose(row.id)">
          {{ row.product_name_snapshot }} · {{ row.variant_name_snapshot }}
        </button>
      </li>
    </ul>
    <nav v-if="orders.status.value === 'success' && !orders.error.value && pages > 1" class="review-actions" aria-label="หน้ารายการที่ซื้อ">
      <button type="button" class="button-secondary" :disabled="busy || page <= 1" @click="changePage(page - 1)">ก่อนหน้า</button>
      <span>หน้า {{ page }} / {{ pages }}</span>
      <button type="button" class="button-secondary" :disabled="busy || page >= pages" @click="changePage(page + 1)">ถัดไป</button>
    </nav>
    <section v-if="item" class="review-product">
      <h2 ref="productHeading" tabindex="-1">{{ item.product_name_snapshot }}</h2>
      <p v-if="publicReviews.status.value === 'pending'" role="status">กำลังโหลดรีวิว…</p>
      <div v-else-if="publicReviews.error.value" class="state-panel error-panel" role="alert">
        โหลดรีวิวไม่สำเร็จ <button ref="reviewRetry" type="button" class="button-secondary" @click="retryReviews">ลองโหลดรีวิวอีกครั้ง</button>
      </div>
      <p v-else-if="!publicReviews.data.value?.total">ยังไม่มีรีวิวที่เผยแพร่</p>
      <ul v-else class="review-items">
        <li v-for="review in publicReviews.data.value.data" :key="review.id">
          <strong>{{ review.rating }} จาก 5 ดาว</strong>
          <p v-if="review.body" class="review-body">{{ review.body }}</p>
          <time :datetime="review.created_at">{{ new Date(review.created_at).toLocaleDateString('th-TH') }}</time>
        </li>
      </ul>
      <p v-if="submitted.includes(item.id)" role="status">ส่งรีวิวแล้ว รอทีมงานตรวจสอบ</p>
      <template v-else-if="publicReviews.status.value === 'success' && !publicReviews.error.value && publicReviews.data.value?.total === 0">
        <button v-if="!drafting" ref="writeButton" type="button" class="button-secondary" @click="openDraft">เขียนรีวิว</button>
        <form v-else @submit.prevent="submit">
          <label class="form-field">คะแนน
            <select ref="ratingInput" v-model.number="rating" :disabled="busy" required>
              <option :value="null">เลือกคะแนน</option>
              <option v-for="score in 5" :key="score" :value="score">{{ score }} ดาว</option>
            </select>
          </label>
          <label class="form-field">ข้อความรีวิว <textarea v-model.trim="body" maxlength="4000" rows="4" :readonly="busy" /></label>
          <p v-if="failure" class="state-panel error-panel" role="alert">{{ failure }}</p>
          <div class="review-actions">
            <button type="submit" class="form-submit" :disabled="busy || !rating">ส่งรีวิว</button>
            <button type="button" class="button-secondary" :disabled="busy" @click="cancelDraft">ยกเลิก</button>
          </div>
        </form>
      </template>
    </section>
    </div>
  </section>
</template>

<style scoped>
.review-items { padding: 0; list-style: none; display: grid; gap: 8px; }
.review-product { margin-top: 16px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); overflow-wrap: anywhere; }
.review-product h2 { font-size: 18px; }
.review-items button { max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
.review-body { white-space: pre-wrap; }
.review-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.page-wrap { max-width: none; }
.reviews-panel { padding: 16px; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; }
.reviews-panel > h2 { margin: 0 0 4px; font-size: 21px; }
.reviews-hero { display:flex; align-items:center; gap:12px; min-height:84px; padding:12px 18px; margin:10px 0; border:1px solid var(--border); border-radius:13px; background:repeating-linear-gradient(132deg,transparent 0 100px,rgb(255 255 255 / 12%) 100px 145px,transparent 145px 210px),linear-gradient(115deg,var(--surface),var(--surface-soft) 62%,#b9d0e9); }
.hero-decoration { width:66px; height:66px; margin-left:auto; color:#719cc8; opacity:.8; flex:none; }
.reviews-hero h2, .reviews-panel .review-list-heading { font-weight:700; }
.review-access { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin:12px 0; color:var(--muted); }
.review-access a { font-weight:700; color:var(--primary-text); }
.review-list-heading::before { content:'◆'; color:var(--primary-text); font-size:12px; margin-right:6px; }
:global(.dark) .reviews-hero { background:linear-gradient(115deg,var(--surface),var(--surface-soft)); }
.breadcrumb a { color:var(--primary-text); font-weight:700; }
.reviews-heart { display:grid; place-items:center; width:38px; height:38px; flex:none; border:1px solid var(--border); border-radius:10px; background:var(--surface); color:var(--primary-text); }
.reviews-heart svg { width:22px; height:22px; }
.reviews-hero h2, .reviews-hero p, .review-summary p { margin:0; }
.reviews-hero h2 { font-size:22px; }
.reviews-hero p, .review-summary p { color:var(--muted); font-size:14px; }
.review-summary { display:grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap:20px; margin-bottom:18px; }
.average-rating { display:block; margin:8px 0; color:var(--primary-text); font-size:40px; line-height:1.2; }
.rating-stars { color:#a07727; font-size:23px; }
.rating-distribution { margin:0; }
.rating-distribution > div { display:flex; justify-content:space-between; gap:8px; padding:8px 0; border-bottom:1px solid var(--border); color:var(--muted); font-size:14px; }
.rating-distribution > div:last-child { border-bottom:0; }
.rating-distribution dd { margin:0; font-weight:700; }
.reviews-panel .review-list-heading { margin:0 0 8px; font-size:20px; }
.review-filters { display:flex; flex-wrap:wrap; gap:6px; }
.review-filters [aria-pressed="true"] { background:var(--primary); color:white; }
.review-filters button:disabled { opacity:.6; }
@media(max-width:640px) { .review-summary { grid-template-columns:minmax(0,1fr); gap:8px; } .reviews-hero { padding:10px; } }
</style>
