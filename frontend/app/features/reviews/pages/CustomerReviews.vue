<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { api } from '../../../adapters/http/api'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { CustomerReviewPageSchema, CreateCustomerReviewSchema, type CustomerReviewPage } from '@socialone/contracts'

const { locale } = useI18n()
const th = computed(() => locale.value === 'th')
const page = ref<CustomerReviewPage>()
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const orderId = ref('')
const rating = ref(5)
const body = ref('')
const saved = ref(false)
const labels = computed(() => th.value ? {
  title: 'รีวิวจากลูกค้า', intro: 'อ่านประสบการณ์ที่ผู้เล่นส่งเข้ามา', average: 'คะแนนเฉลี่ย', reviews: 'รีวิว',
  verified: 'ยืนยันคำสั่งซื้อแล้ว', sample: 'ข้อมูลตัวอย่างสำหรับ Local QA ยังไม่ใช่รีวิวที่ยืนยันการซื้อ',
  write: 'เขียนรีวิวหลังใช้บริการ', order: 'รหัสคำสั่งซื้อ', score: 'คะแนน', detail: 'ความคิดเห็น (10–1,200 ตัวอักษร)',
  submit: 'ส่งรีวิว', saved: 'บันทึกรีวิวตัวอย่างแล้ว', retry: 'โหลดอีกครั้ง', empty: 'ยังไม่มีรีวิว',
} : {
  title: 'Customer reviews', intro: 'Experiences submitted by players', average: 'Average rating', reviews: 'reviews',
  verified: 'Purchase verified', sample: 'Local QA sample data; purchase has not been verified',
  write: 'Review a completed order', order: 'Order ID', score: 'Rating', detail: 'Review (10–1,200 characters)',
  submit: 'Submit review', saved: 'Sample review saved', retry: 'Reload', empty: 'No reviews yet',
})

async function load() {
  loading.value = true; error.value = ''
  try { page.value = CustomerReviewPageSchema.parse(await api('customer-reviews')) }
  catch (failure) { error.value = (failure as Error).message }
  finally { loading.value = false }
}
async function submit() {
  if (saving.value) return
  const parsed = CreateCustomerReviewSchema.safeParse({ order_id: orderId.value, rating: rating.value, body: body.value })
  if (!parsed.success) { error.value = th.value ? 'ตรวจสอบรหัสคำสั่งซื้อ คะแนน และความคิดเห็นอีกครั้ง' : 'Check the order ID, rating and review text.'; return }
  saving.value = true; error.value = ''; saved.value = false
  try { await api('customer-reviews', { body: parsed.data }); orderId.value = ''; body.value = ''; saved.value = true; await load() }
  catch (failure) { error.value = (failure as Error).message }
  finally { saving.value = false }
}
onMounted(load)
</script>

<template>
  <main class="customer-reviews page-container">
    <header class="page-heading"><p class="eyebrow">SocialOne</p><h1>{{ labels.title }}</h1><p>{{ labels.intro }}</p></header>
    <section class="reviews-summary surface" aria-live="polite">
      <div class="reviews-score"><strong>{{ page?.average_rating.toFixed(1) ?? '—' }}</strong><span aria-label="5 stars">★★★★★</span><small>{{ labels.average }} · {{ page?.total ?? 0 }} {{ labels.reviews }}</small></div>
      <p class="reviews-sample-note">{{ labels.sample }}</p>
    </section>
    <p v-if="loading" role="status">{{ th ? 'กำลังโหลดรีวิว' : 'Loading reviews' }}</p>
    <section v-else-if="error" class="surface reviews-state" role="alert"><p>{{ error }}</p><button type="button" @click="load"><RefreshCw :size="16" />{{ labels.retry }}</button></section>
    <section v-else-if="!page?.items.length" class="surface reviews-state" role="status">{{ labels.empty }}</section>
    <section v-else class="customer-review-list" :aria-label="labels.reviews">
      <article v-for="review in page.items" :key="review.id" class="customer-review surface">
        <header><strong>{{ review.display_name }}</strong><span class="review-stars" :aria-label="`${review.rating} / 5`">{{ '★'.repeat(review.rating) }}{{ '☆'.repeat(5 - review.rating) }}</span></header>
        <p>{{ review.body }}</p><small>{{ new Date(review.created_at).toLocaleDateString(locale) }} · {{ review.verified_purchase ? labels.verified : labels.sample }}</small>
      </article>
    </section>
    <section class="surface review-form-panel">
      <h2>{{ labels.write }}</h2><p v-if="saved" role="status">{{ labels.saved }}</p><p v-if="error && !loading" role="alert">{{ error }}</p>
      <form @submit.prevent="submit">
        <label>{{ labels.order }}<input v-model="orderId" required maxlength="80" autocomplete="off"></label>
        <label>{{ labels.score }}<select v-model.number="rating"><option v-for="score in [5,4,3,2,1]" :key="score" :value="score">{{ score }} / 5</option></select></label>
        <label>{{ labels.detail }}<textarea v-model="body" required minlength="10" maxlength="1200" rows="4"></textarea></label>
        <button type="submit" :disabled="saving">{{ saving ? (th ? 'กำลังบันทึก' : 'Saving') : labels.submit }}</button>
      </form>
      <LocaleLink to="/orders">{{ th ? 'ดูคำสั่งซื้อ' : 'View orders' }}</LocaleLink>
    </section>
  </main>
</template>

<style scoped>
.customer-reviews { display: grid; gap: 1rem; padding-block: 2rem; }
.reviews-summary { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding: 1.25rem; }
.reviews-score { display: grid; gap: .2rem; }.reviews-score strong { font-size: 2rem; }.reviews-score span,.review-stars { color: #e8a52b; letter-spacing: .12em; }.reviews-sample-note,.customer-review small { color: var(--secondary); }
.customer-review-list { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,18rem),1fr)); gap: .75rem; }.customer-review { padding: 1rem; }.customer-review header { display:flex; justify-content:space-between; gap:.75rem; }.customer-review p { line-height:1.65; }
.review-form-panel { padding:1.25rem; }.review-form-panel form { display:grid; gap:.75rem; max-inline-size:42rem; }.review-form-panel label { display:grid; gap:.35rem; }.review-form-panel input,.review-form-panel select,.review-form-panel textarea { min-block-size:2.75rem; padding:.6rem; border:1px solid var(--border); border-radius:var(--radius-control); background:var(--surface-raised); color:var(--text); font:inherit; }.review-form-panel button,.reviews-state button { inline-size:fit-content; min-block-size:2.75rem; padding:.6rem 1rem; border:0; border-radius:var(--radius-control); background:var(--electric-strong); color:white; font-weight:700; }.review-form-panel a { display:inline-flex; margin-block-start:1rem; }
</style>
