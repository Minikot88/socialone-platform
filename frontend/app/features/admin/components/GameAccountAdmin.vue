<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'
import { api, type Game } from '../../../adapters/http/api'
import { useSession } from '../../../stores/session'
import { formatGameAccountPrice } from '../../game-accounts/services/game-accounts'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'

const listingSchema = z.object({
  game_id: z.number().int().positive(), title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(5000), price_minor: z.number().int().min(0).max(1e12),
  currency: z.string().regex(/^[A-Z]{3}$/), rank: z.string().trim().min(1).max(100),
  level: z.number().int().min(0).max(100000), skin_count: z.number().int().min(0).max(1000000),
  seller_contact_kind: z.enum(['line', 'facebook']), seller_contact_url: z.string().url().max(2048),
  seller_contact_consent_reference: z.string().max(500).nullable(),
  seller_contact_consent_at: z.string().datetime().nullable(),
  ownership_evidence_reference: z.string().max(1000).nullable(), ownership_verified_at: z.string().datetime().nullable(),
  game_policy_evidence_reference: z.string().max(1000).nullable(), game_policy_verified_at: z.string().datetime().nullable(),
  image_url: z.string().url().nullable(), image_alt: z.string().max(300).nullable(),
  image_rights_note: z.string().max(1000).nullable(), image_rights_source_url: z.string().url().nullable(),
  image_rights_checked_at: z.string().datetime().nullable(), image_rights_expires_at: z.string().datetime().nullable(),
}).superRefine((value, ctx) => {
  try {
    const url = new URL(value.seller_contact_url)
    const allowed = value.seller_contact_kind === 'line' ? ['line.me','lin.ee'] : ['facebook.com','www.facebook.com']
    if (url.protocol !== 'https:' || !allowed.includes(url.hostname) || url.pathname === '/' || url.username || url.password || url.port)
      ctx.addIssue({ code: 'custom', path: ['seller_contact_url'], message: 'Invalid seller contact URL' })
  } catch { /* URL validation is handled above. */ }
  for (const [reference, date] of [
    [value.seller_contact_consent_reference, value.seller_contact_consent_at],
    [value.ownership_evidence_reference, value.ownership_verified_at],
    [value.game_policy_evidence_reference, value.game_policy_verified_at],
  ]) if (Boolean(reference) !== Boolean(date)) ctx.addIssue({ code: 'custom', message: 'Evidence requires a reference and date' })
  if (value.image_url && ![value.image_alt, value.image_rights_note, value.image_rights_source_url, value.image_rights_checked_at].every(Boolean))
    ctx.addIssue({ code: 'custom', message: 'Image rights evidence is required' })
  if (!value.image_url && [value.image_alt, value.image_rights_note, value.image_rights_source_url, value.image_rights_checked_at, value.image_rights_expires_at].some(Boolean))
    ctx.addIssue({ code: 'custom', message: 'Image rights require an image' })
})
type ListingInput = z.infer<typeof listingSchema>
type Listing = ListingInput & { id: number; state: string }
type Review = { id: number; listing_id: number; state: string; submitted_at: string }
type ReviewDetail = { listing: Listing; state: string; can_decide: boolean; changed: boolean }
const session = useSession()
const { locale } = useI18n()
const text = (th: string, en: string) => locale.value === 'th' ? th : en
const canCatalog = computed(() => session.account?.permissions.includes('catalog') === true)
const canPublish = computed(() => session.account?.permissions.includes('publish') === true)
const listings = ref<Listing[]>([])
const reviews = ref<Review[]>([])
const games = ref<Game[]>([])
const busy = ref(false)
const error = ref('')
const notice = ref('')
const search = ref('')
const filter = ref('')
const reviewState = ref<'pending' | 'approved' | 'rejected' | 'superseded'>('pending')
const selectedReview = ref<ReviewDetail>()
const reviewId = ref<number>()
const reason = ref('')
const editing = ref<number | 'new'>()
const price = ref('')
const dates = reactive<Record<string, string>>({})
function blank(): ListingInput {
  return { game_id: 0, title: '', description: '', price_minor: 0, currency: 'THB', rank: '', level: 0, skin_count: 0,
    seller_contact_kind: 'line', seller_contact_url: '', seller_contact_consent_reference: null, seller_contact_consent_at: null,
    ownership_evidence_reference: null, ownership_verified_at: null, game_policy_evidence_reference: null, game_policy_verified_at: null,
    image_url: null, image_alt: null, image_rights_note: null, image_rights_source_url: null,
    image_rights_checked_at: null, image_rights_expires_at: null }
}
const form = reactive<ListingInput>(blank())
const evidence = [
  { reference: 'seller_contact_consent_reference', date: 'seller_contact_consent_at', label: 'Seller consent' },
  { reference: 'ownership_evidence_reference', date: 'ownership_verified_at', label: 'Ownership' },
  { reference: 'game_policy_evidence_reference', date: 'game_policy_verified_at', label: 'Game policy' },
] as const
const visible = computed(() => listings.value.filter(row => (!filter.value || row.state === filter.value) &&
  (!search.value || (row.title + ' ' + row.id + ' ' + row.game_id).toLowerCase().includes(search.value.toLowerCase()))))
function localDate(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
function edit(row?: Listing) {
  editing.value = row?.id ?? 'new'
  Object.assign(form, blank(), row ?? {})
  price.value = row ? String(row.price_minor / 100) : ''
  for (const field of [...evidence.map(item => item.date), 'image_rights_checked_at', 'image_rights_expires_at'] as const)
    dates[field] = localDate(form[field])
  error.value = ''; notice.value = ''
}
async function load() {
  busy.value = true; error.value = ''
  try {
    if (canCatalog.value) {
      const [rows, catalog] = await Promise.all([
        api<{ listings: Listing[] }>('market/game-accounts/staff/listings'),
        api<{ games: Game[] }>('market/catalog'),
      ])
      listings.value = rows.listings
      games.value = catalog.games.filter(game => game.source === 'live' || import.meta.env.VITE_LOCAL_FRONTEND === '1')
    }
    if (canPublish.value) reviews.value = (await api<{ reviews: Review[] }>('market/game-accounts/staff/reviews?state=' + reviewState.value)).reviews
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
async function save() {
  if (busy.value || !canCatalog.value || editing.value === undefined) return
  const input = blank()
  for (const key of Object.keys(input) as (keyof ListingInput)[]) Object.assign(input, { [key]: form[key] })
  input.price_minor = Math.round(Number(price.value) * 100)
  try {
    for (const field of [...evidence.map(item => item.date), 'image_rights_checked_at', 'image_rights_expires_at'] as const)
      input[field] = dates[field] ? new Date(dates[field]!).toISOString() : null
    for (const field of ['seller_contact_consent_reference', 'ownership_evidence_reference', 'game_policy_evidence_reference',
      'image_url', 'image_alt', 'image_rights_note', 'image_rights_source_url'] as const)
      input[field] = input[field]?.trim() || null
    const parsed = listingSchema.safeParse(input)
    if (!parsed.success || !price.value) { error.value = parsed.success ? text('กรุณาระบุราคา','Enter a price') : parsed.error.issues[0]?.message ?? 'Invalid input'; return }
    const id = editing.value
    await action('market/game-accounts/staff/listings' + (id === 'new' ? '' : '/' + id), parsed.data, id === 'new' ? 'POST' : 'PUT')
    if (!error.value) editing.value = undefined
  } catch { error.value = text('วันที่ไม่ถูกต้อง','Invalid date') }
}
async function action(path: string, body: object = {}, method: 'POST' | 'PUT' = 'POST') {
  if (busy.value) return
  busy.value = true; error.value = ''; notice.value = ''
  try {
    await api(path, { body, csrf: session.account?.csrf, method })
    notice.value = text('บันทึกแล้ว','Saved')
    selectedReview.value = undefined; reviewId.value = undefined
    await load()
  } catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
async function openReview(id: number) {
  busy.value = true; error.value = ''; selectedReview.value = undefined; reviewId.value = id; reason.value = ''
  try { selectedReview.value = await api<ReviewDetail>('market/game-accounts/staff/reviews/' + id) }
  catch (failure) { error.value = (failure as Error).message }
  finally { busy.value = false }
}
function confirmAction(id: number, operation: 'review' | 'archive' | 'revoke-contact-consent') {
  if (window.confirm(text('ยืนยันการดำเนินการกับประกาศนี้คะ', 'Confirm this listing action?')))
    void action('market/game-accounts/staff/listings/' + id + '/' + operation)
}
onMounted(load)
</script>

<template>
  <header class="page-heading"><h1>{{ text('จัดการประกาศไอดีเกม','Game account listings') }}</h1>
    <LocaleLink to="/admin">{{ text('กลับศูนย์จัดการ','Back to admin') }}</LocaleLink></header>
  <p v-if="error" role="alert">{{ error }}</p><p v-if="notice" role="status">{{ notice }}</p>
  <p v-if="!canCatalog && !canPublish" role="alert">{{ text('ไม่มีสิทธิ์เข้าถึง','Access denied') }}</p>
  <template v-else>
    <section v-if="canCatalog" class="surface listing-admin">
      <div class="button-row"><h2>{{ text('ประกาศ','Listings') }}</h2><button :disabled="busy" @click="edit()">{{ text('เพิ่มฉบับร่าง','New draft') }}</button></div>
      <form v-if="editing !== undefined" class="listing-editor" @submit.prevent="save">
        <label>{{ text('เกม','Game') }}<select v-model.number="form.game_id" required><option :value="0" disabled>—</option><option v-for="game in games" :key="game.id" :value="game.id">{{ game.name }}</option></select></label>
        <label>{{ text('ชื่อประกาศ','Title') }}<input v-model="form.title" required maxlength="160"></label>
        <label>{{ text('รายละเอียด','Description') }}<textarea v-model="form.description" required maxlength="5000"></textarea></label>
        <label>{{ text('ราคา','Price') }}<input v-model="price" type="number" min="0" step=".01" required></label>
        <label>Currency<input v-model="form.currency" pattern="[A-Z]{3}" maxlength="3" required></label>
        <label>Rank<input v-model="form.rank" maxlength="100" required></label>
        <label>Level<input v-model.number="form.level" type="number" min="0" max="100000" required></label>
        <label>Skins<input v-model.number="form.skin_count" type="number" min="0" max="1000000" required></label>
        <label>Contact<select v-model="form.seller_contact_kind"><option value="line">LINE</option><option value="facebook">Facebook</option></select></label>
        <label>Contact URL<input v-model="form.seller_contact_url" type="url" required></label>
        <fieldset v-for="item in evidence" :key="item.date"><legend>{{ item.label }}</legend>
          <label>Reference<input v-model="form[item.reference]" maxlength="1000" @input="form[item.reference] ||= null"></label>
          <label>Verified at<input v-model="dates[item.date]" type="datetime-local"></label>
        </fieldset>
        <fieldset><legend>{{ text('ภาพและสิทธิ์','Image and rights') }}</legend>
          <label>Image URL<input v-model="form.image_url" type="url"></label>
          <label>Alt<input v-model="form.image_alt" maxlength="300"></label>
          <label>Rights note<input v-model="form.image_rights_note" maxlength="1000"></label>
          <label>Rights source URL<input v-model="form.image_rights_source_url" type="url"></label>
          <label>Checked at<input v-model="dates.image_rights_checked_at" type="datetime-local"></label>
          <label>Expires at<input v-model="dates.image_rights_expires_at" type="datetime-local"></label>
        </fieldset>
        <div class="button-row"><button class="primary" :disabled="busy">{{ text('บันทึกฉบับร่าง','Save draft') }}</button>
          <button type="button" @click="editing = undefined">{{ text('ยกเลิก','Cancel') }}</button></div>
      </form>
      <div class="button-row"><label>{{ text('ค้นหา','Search') }}<input v-model="search" type="search"></label>
        <label>{{ text('สถานะ','State') }}<select v-model="filter"><option value="">All</option><option v-for="state in ['draft','pending_review','published','rejected','archived']" :key="state">{{ state }}</option></select></label></div>
      <p v-if="!visible.length" role="status">{{ text('ไม่พบประกาศ','No listings') }}</p>
      <article v-for="row in visible" :key="row.id" class="listing-row">
        <strong>{{ row.title }} · #{{ row.id }}</strong><span>{{ formatGameAccountPrice(row.price_minor, row.currency, locale) }} · {{ row.state }}</span>
        <div class="button-row">
          <button v-if="['draft','rejected'].includes(row.state)" :disabled="busy" @click="edit(row)">{{ text('แก้ไข','Edit') }}</button>
          <button v-if="row.state === 'draft'" :disabled="busy" @click="confirmAction(row.id, 'review')">{{ text('ส่งตรวจ','Submit review') }}</button>
          <button v-if="row.state !== 'archived'" :disabled="busy" @click="confirmAction(row.id, 'archive')">{{ text('เก็บถาวร','Archive') }}</button>
          <button v-if="row.state !== 'archived'" :disabled="busy" @click="confirmAction(row.id, 'revoke-contact-consent')">{{ text('ถอนความยินยอม','Revoke contact consent') }}</button>
        </div>
      </article>
    </section>
    <section v-if="canPublish" class="surface listing-admin">
      <h2>{{ text('คิวตรวจประกาศ','Listing review queue') }}</h2>
      <label>{{ text('สถานะ','State') }}<select v-model="reviewState" @change="load"><option v-for="state in ['pending','approved','rejected','superseded']" :key="state">{{ state }}</option></select></label>
      <p v-if="!reviews.length" role="status">{{ text('ไม่มีรายการตรวจ','No reviews') }}</p>
      <button v-for="review in reviews" :key="review.id" :disabled="busy" @click="openReview(review.id)">#{{ review.id }} · {{ review.listing_id }} · {{ review.state }}</button>
      <article v-if="selectedReview" class="listing-row">
        <h3>{{ selectedReview.listing.title }}</h3><p>{{ selectedReview.listing.description }}</p>
        <p>{{ selectedReview.listing.rank }} · {{ selectedReview.listing.level }} · {{ selectedReview.listing.skin_count }}</p>
        <p v-if="selectedReview.changed || !selectedReview.can_decide">{{ text('ไม่สามารถตัดสินรายการนี้ได้','This review cannot be decided') }}</p>
        <template v-else-if="reviewId">
          <label>{{ text('เหตุผล','Reason') }}<textarea v-model="reason" maxlength="1000"></textarea></label>
          <div class="button-row"><button :disabled="busy" @click="action('market/game-accounts/staff/reviews/' + reviewId + '/decision', { decision: 'approve', reason })">Approve</button>
            <button :disabled="busy || reason.trim().length < 10" @click="action('market/game-accounts/staff/reviews/' + reviewId + '/decision', { decision: 'reject', reason })">Reject</button></div>
        </template>
      </article>
    </section>
  </template>
</template>

<style scoped>
.listing-admin, .listing-editor, .listing-row { display: grid; gap: .75rem; min-inline-size: 0; }
.listing-editor { grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); padding: .8rem; border: 1px solid var(--border); border-radius: .6rem; }
.listing-editor fieldset, .listing-editor .button-row { grid-column: 1 / -1; }
.listing-editor fieldset { display: flex; flex-wrap: wrap; gap: .7rem; }
.listing-row { padding: .7rem; border-block-start: 1px solid var(--border); overflow-wrap: anywhere; }
</style>
