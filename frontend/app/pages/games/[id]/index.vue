<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { productArtwork, type ProductArtworkSource } from "~/utils/product-artwork"
import { useCatalogAvailability } from "~/composables/useCatalogAvailability"
import { ApiRequestError } from '@socialone/api-client'
import { gameReviewDraftKey } from '../../../utils/game-review-draft'
import { asNuxtApiError } from '~/utils/nuxt-api-error'
const formatMinorUnits = useCurrencyPrecision()

type Price = { currency_code: string; retail_minor: string }
type Variant = {
  id: string; name: string; quantity?: string | number | null
  fromGameVariantDetailsVariantId?: { game_currency?: string | null; quantity?: string | number | null; region_code?: string | null } | null
  fromCatalogPricesVariantId: Price[]
}
type GameServer = { id: string; region_code: string; server_code: string; label: string }
type Game = ProductArtworkSource & {
  id: string; slug: string; name: string; description?: string | null; fromCatalogProductVariantsProductId: Variant[]
  fromGameGameDetailsProductId?: { game_code?: string | null; region_policy?: string | null; fromGameGameServersGameId?: GameServer[] } | null
}
type Field = { field_key: string; label: string; required: boolean; sensitive?: boolean; value_type: string; validation?: { options?: string[] } }
type Requirements = { fields?: Field[] } | Field[]
type Check = { valid: boolean; errors?: Record<string, string> }

const route = useRoute()
const { $api } = useNuxtApp()
const id = computed(() => String(route.params.id))
const draft = inject(gameReviewDraftKey)
const saved = draft?.value?.gameId === id.value ? draft.value : null
const { data: response, status, error, refresh } = await useAsyncData<Game>(
  () => `game-detail:${id.value}`,
  () => $api.getJson<Game>(`v1/games/${encodeURIComponent(id.value)}`).catch(asNuxtApiError),
)
const data = computed(() => status.value === 'success' && !error.value && response.value?.id === id.value ? response.value : undefined)
type GameList = { data: Array<Pick<Game, 'id' | 'name'> & ProductArtworkSource> }
const { data: games, error: gamesError, refresh: refreshGames } = await useAsyncData<GameList>(
  'game-detail-navigation',
  () => $api.getJson<GameList>('v1/catalog/products?productType=game&page=1&pageSize=24&sort=name'),
)
const pickerGames = computed(() => {
  const rows = games.value?.data ?? []
  const current = data.value
  return current && !rows.some(game => game.id === current.id) ? [current, ...rows] : rows
})
const gameDetails = computed(() => data.value?.fromGameGameDetailsProductId)
const regionPolicy = computed(() => {
  switch (gameDetails.value?.region_policy) {
    case 'global': return 'ทั่วโลก'
    case 'region_locked': return 'จำกัดภูมิภาค'
    default: return undefined
  }
})
type Activity = {
  id: string; slug: string; body?: { title?: string; summary?: string | null };
  fromContentActivityAssetsActivityId?: Array<{ usage: string; relatedAssetId: { id: string; mime_type: string; artwork_url: string | null } }>;
}
const {data: activities, error: activityError, refresh: refreshActivities} = await useAsyncData(
  () => 'game-activities:' + id.value,
  () => $api.getJson<{data:Activity[];total:number}>('v1/content/activities/games/' + encodeURIComponent(id.value) + '?page=1&pageSize=6'),
)
const approvedArtwork = new Set(['/v49/activity-rov-skin.webp', '/v49/activity-esports-arena.webp', '/v49/socialone-market-games.webp', '/v49/socialone-market-social.webp', '/v49/socialone-hero-controller.webp', '/v49/socialone-service-game-codes.webp'])
function approvedArtworkUrl(value: unknown): string | undefined {
  return typeof value === 'string' && approvedArtwork.has(value) ? value : undefined
}
function activityArt(item: Activity) {
  const assets = item.fromContentActivityAssetsActivityId ?? []
  const asset = assets.find(a => a.usage === 'poster') ?? assets.find(a => a.usage === 'thumbnail') ?? assets[0]
  return approvedArtworkUrl(asset?.relatedAssetId?.artwork_url)
}
const variantId = ref(saved?.variantId ?? '')
const variants = computed(() => data.value?.fromCatalogProductVariantsProductId ?? [])
const selected = computed(() => variants.value.find(variant => variant.id === variantId.value))
function packageAmount(variant: Variant) {
  const details = variant.fromGameVariantDetailsVariantId
  const amount = details?.quantity ?? variant.quantity
  const currency = details?.game_currency?.trim()
  if (amount === null || amount === undefined || !/^\d+(?:\.\d+)?$/u.test(String(amount))) return 'ยังไม่ทราบจำนวนในเกม'
  return currency ? `${amount} ${currency}` : `${amount} (ยังไม่ระบุหน่วยในเกม)`
}
function packagePrice(variant?: Variant): string | undefined {
  const price = variant?.fromCatalogPricesVariantId?.[0]
  if (!price || !/^[A-Z]{3}$/u.test(price.currency_code) || !/^\d{1,30}$/u.test(price.retail_minor)) return undefined
  return formatMinorUnits(price.retail_minor, price.currency_code)
}
const selectedPrice = computed(() => packagePrice(selected.value))
watch(variants, (options) => {
  if (!options.some(option => option.id === variantId.value)) variantId.value = options[0]?.id ?? ''
}, { immediate: true })
const packagePath = computed(() => `v1/games/${encodeURIComponent(id.value)}/packages/${encodeURIComponent(variantId.value)}`)
const { data: requirements, status: reqStatus, error: reqError, refresh: refreshReq } = await useAsyncData<{ variantId: string; fields: Field[] }>(
  () => `game-inputs:${id.value}:${variantId.value}`,
  async () => {
    const currentVariant = variantId.value
    if (!currentVariant) return { variantId: currentVariant, fields: [] }
    const response = await $api.getJson<Requirements>(`${packagePath.value}/input-requirements`)
    return { variantId: currentVariant, fields: Array.isArray(response) ? response : response.fields ?? [] }
  },
)
const fields = computed(() => reqStatus.value === 'success' && requirements.value?.variantId === variantId.value ? requirements.value?.fields ?? [] : [])
const values = ref<Record<string, string | number | boolean>>({ ...saved?.values })
const result = ref<Check | null>(saved ? { valid: true } : null)
const checking = ref(false)
const ready = ref(false)
const formError = ref('')
const gameForm = ref<HTMLFormElement | null>(null)
const errors = computed(() => result.value?.valid === false ? result.value.errors : undefined)
function fieldLabel(key: string) {
  return fields.value.find(field => field.field_key === key)?.label ?? key
}
function errorId(key: string) {
  return `game-input-error-${encodeURIComponent(key)}`
}
function a11yError(key: string) {
  return errors.value?.[key] ? { 'aria-invalid': true, 'aria-describedby': errorId(key) } : {}
}
onMounted(() => { ready.value = true })
function clearResult() {
  if (draft) draft.value = null
  result.value = null
  formError.value = ''
}
watch(variantId, () => {
  values.value = {}
  clearResult()
})

async function validate() {
  if (!ready.value || !catalogAvailable.value || !selectedPrice.value || !variantId.value || reqStatus.value !== 'success' || checking.value || !fields.value.length) return
  const path = packagePath.value
  const payload = Object.fromEntries(fields.value
    .filter(field => field.value_type === 'boolean' || values.value[field.field_key] !== undefined)
    .map(field => [field.field_key, values.value[field.field_key] ?? false]))
  checking.value = true
  clearResult()
  try {
    const check = await $api.postJson<typeof payload, Check>(`${path}/input-validation`, payload)
    if (path === packagePath.value) {
      result.value = check
      if (draft && check.valid) {
        const reviewValues = Object.fromEntries(fields.value
          .filter(field => !field.sensitive && values.value[field.field_key] !== undefined)
          .map(field => [field.field_key, values.value[field.field_key]!]))
        draft.value = { gameId: id.value, variantId: variantId.value, values: reviewValues }
      }
    }
  } catch (error) {
    if (path === packagePath.value) formError.value = error instanceof ApiRequestError ? 'ตรวจสอบข้อมูลไม่สำเร็จ' : 'เชื่อมต่อระบบไม่ได้'
  } finally {
    checking.value = false
  }
  if (path === packagePath.value && errors.value) {
    await nextTick()
    gameForm.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }
}
const { available: catalogAvailable, message: availabilityMessage, canRetry: canRetryAvailability, retry: retryAvailability } = useCatalogAvailability(() => selected.value?.id ?? "")
const { locale: availabilityLocale } = useI18n()
const useEnglishAvailability = computed(() => availabilityLocale.value === 'en')
</script>

<template>
  <section class="page-wrap">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / <NuxtLink to="/catalog/game-topup">เติมเกม</NuxtLink> / รายละเอียดเกมและเลือกแพ็กเกจ</p>
    <section class="game-market-hero">
      <div><span class="hero-kicker"><StoreIcon name="game" /> SocialOne Marketplace</span><h1>ตลาดเติมเกมออนไลน์</h1>
        <p>เลือกเกม กรอกข้อมูล และเลือกแพ็กเกจที่เปิดให้บริการ</p>
        <div class="hero-links"><span><StoreIcon name="shield" /> โหมดทดลอง</span><NuxtLink to="/help"><StoreIcon name="help" /> ศูนย์ช่วยเหลือ</NuxtLink></div>
      </div>
    </section>
    <section class="game-picker" aria-labelledby="game-picker-title">
      <div class="game-picker-heading"><h2 id="game-picker-title">เลือกเกมที่ต้องการเติม</h2>
        <NuxtLink to="/catalog/game-topup">ดูทั้งหมด</NuxtLink>
      </div>
      <div v-if="pickerGames.length" class="game-picker-rail">
        <NuxtLink v-for="game in pickerGames" :key="game.id" :to="'/games/' + encodeURIComponent(game.id)"
          :aria-current="game.id === id ? 'page' : undefined" class="game-picker-item">
          <span class="game-picker-art" aria-hidden="true"><img v-if="productArtwork(game)" :src="productArtwork(game)" alt="" loading="lazy"><StoreIcon v-else name="game" /></span><strong>{{ game.name }}</strong>
        </NuxtLink>
      </div>
      <button v-if="gamesError" type="button" class="button-secondary" @click="refreshGames()">ลองโหลดรายการเกมอีกครั้ง</button>
      <p v-else-if="!pickerGames.length" class="game-picker-empty" role="status"><StoreIcon name="game" /> ยังไม่มีเกมที่เปิดให้บริการ</p>
    </section>
      <div class="game-layout">
        <aside class="game-steps"><h2><StoreIcon name="orders" /> ขั้นตอนการเติมเกม</h2>
          <ol><li><strong>เลือกเกม</strong><small>เลือกเกมที่ต้องการ</small></li>
            <li><strong>กรอกข้อมูล</strong><small>ระบุข้อมูลบัญชีเกม</small></li>
            <li><strong>เลือกแพ็กเกจ</strong><small>เลือกแพ็กเกจที่เปิดเผย</small></li>
            <li><strong>ตรวจสอบรายการ</strong><small>ตรวจสอบก่อนดำเนินการ</small></li></ol>
        </aside>
        <div class="game-workspace">
      <header v-if="data" class="game-heading">
        <span class="game-heading-art" aria-hidden="true"><img v-if="productArtwork(data)" :src="productArtwork(data)" alt=""><StoreIcon v-else name="game" /></span>
        <div><h2 class="page-title">{{ data.name }}</h2>
          <p v-if="data.description" class="page-intro">{{ data.description }}</p>
          <NuxtLink class="button-secondary guide-link" :to="'/games/guide/' + encodeURIComponent(data.id)">วิธีค้นหา UID</NuxtLink></div>
      </header>
      <header v-else class="game-heading">
        <span class="game-heading-art empty-heading-art" aria-hidden="true"><StoreIcon name="game" /></span>
        <div><h2 class="page-title">รายละเอียดเกม</h2><p class="page-intro">เลือกเกมและแพ็กเกจที่เผยแพร่</p></div>
      </header>
      <dl v-if="data && gameDetails" class="game-source-details" aria-label="ข้อมูลเกมที่เผยแพร่">
        <div><dt>รหัสเกม</dt><dd>{{ gameDetails.game_code || 'ยังไม่ระบุ' }}</dd></div>
        <div><dt>นโยบายภูมิภาค</dt><dd>{{ regionPolicy ?? 'ยังไม่ระบุ' }}</dd></div>
        <div><dt>เซิร์ฟเวอร์ที่เปิดใช้งาน</dt><dd>
          <template v-if="gameDetails.fromGameGameServersGameId?.length">
            <span v-for="server in gameDetails.fromGameGameServersGameId" :key="server.id" class="game-server-label">
              {{ [server.label, server.region_code, server.server_code].filter(Boolean).join(' · ') }}
            </span>
          </template>
          <template v-else>ยังไม่มีข้อมูลเซิร์ฟเวอร์</template>
        </dd></div>
      </dl>
      <div v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดรายละเอียดเกม…</div>
      <div v-else-if="error" :class="error.statusCode === 404 ? 'game-not-found' : 'state-panel error-panel'" :role="error.statusCode === 404 ? 'status' : 'alert'">
        {{ error.statusCode === 404 ? 'ไม่พบเกมที่เผยแพร่' : 'โหลดเกมไม่สำเร็จ' }}
        <NuxtLink v-if="error.statusCode === 404" class="button-secondary" to="/catalog/game-topup">กลับไปยังรายการเกม</NuxtLink>
        <button v-else class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button>
      </div>
      <section v-if="data" class="game-activities">
        <div class="activity-heading"><div><h3>กิจกรรมและสกินใหม่ {{ data.name }}</h3><p>รายการที่เผยแพร่สำหรับเกมนี้</p></div>
          <NuxtLink to="/activities" class="button-secondary">ดูกิจกรรมทั้งหมด</NuxtLink></div>
        <div v-if="activities?.data.length" class="activity-rail">
          <NuxtLink v-for="item in activities.data" :key="item.id" :to="'/activities/' + encodeURIComponent(item.slug)" class="activity-card">
            <img v-if="activityArt(item)" :src="activityArt(item)" alt="" loading="lazy"><strong>{{ item.body?.title ?? item.slug }}</strong>
          </NuxtLink></div>
        <div v-else-if="activityError" role="alert">โหลดกิจกรรมไม่สำเร็จ <button type="button" class="button-secondary" @click="refreshActivities()">ลองอีกครั้ง</button></div>
        <p v-else class="activity-empty">ยังไม่มีกิจกรรมที่เผยแพร่สำหรับเกมนี้</p>
      </section>
      <section v-else class="game-activities">
        <div class="activity-heading"><div><h3>กิจกรรมและสกินใหม่</h3><p>เลือกเกมที่เผยแพร่เพื่อดูกิจกรรมที่เกี่ยวข้อง</p></div>
          <NuxtLink to="/activities" class="button-secondary">ดูกิจกรรมทั้งหมด</NuxtLink></div>
      </section>
        <section v-if="data" class="game-panel">
          <fieldset :disabled="!ready || checking">
            <legend>แพ็กเกจที่เปิดเผย</legend>
            <label v-for="variant in variants" :key="variant.id" class="game-choice">
              <input v-model="variantId" type="radio" name="game-variant" :value="variant.id">
              <span class="game-choice-details">
                <strong>{{ variant.name }}</strong>
                <small>{{ packageAmount(variant) }}</small>
                <small v-if="variant.fromGameVariantDetailsVariantId?.region_code">ภูมิภาค {{ variant.fromGameVariantDetailsVariantId.region_code }}</small>
                <small v-else>ยังไม่ระบุภูมิภาค</small>
              </span>
              <strong class="game-choice-price">{{ packagePrice(variant) ?? 'ยังไม่กำหนดราคา' }}</strong>
            </label>
          </fieldset>
          <p v-if="availabilityMessage" class="availability-note" role="status">{{ availabilityMessage }}
            <button v-if="canRetryAvailability" type="button" class="button-secondary" @click="retryAvailability()">{{ useEnglishAvailability ? 'Check again' : 'ตรวจสอบอีกครั้ง' }}</button>
          </p>
          <p v-if="!variants.length" class="disabled-note">ไม่มีแพ็กเกจพร้อมขาย</p>
        </section>
        <section v-else class="game-panel empty-game-panel" aria-label="แพ็กเกจและข้อมูลบัญชีเกม">
          <h3>แพ็กเกจที่เปิดเผย</h3><p>ยังไม่มีแพ็กเกจที่เลือกได้</p>
          <h3>ข้อมูลบัญชีเกม</h3><p>เลือกเกมและแพ็กเกจที่เผยแพร่ก่อนกรอกข้อมูล</p>
          <button type="button" class="form-submit" disabled>ตรวจสอบข้อมูล</button>
        </section>
        <form v-if="variantId" ref="gameForm" class="game-panel" :aria-busy="checking" @submit.prevent="validate" @input="clearResult" @change="clearResult">
          <h2>ข้อมูลบัญชีเกม</h2>
          <div v-if="reqStatus === 'pending'" class="state-panel" role="status">กำลังโหลดข้อกำหนด…</div>
          <div v-else-if="reqError" class="state-panel error-panel" role="alert">โหลดข้อกำหนดไม่สำเร็จ <button type="button" class="button-secondary" @click="refreshReq()">ลองอีกครั้ง</button></div>
          <fieldset v-else-if="fields.length" :disabled="!ready || checking">
            <legend>ข้อมูลสำหรับตรวจสอบ</legend>
            <label v-for="field in fields" :key="field.field_key" class="form-field">
              {{ field.label }}
              <select v-if="field.value_type === 'select'" v-model="values[field.field_key]" :required="field.required" v-bind="a11yError(field.field_key)">
                <option value="">เลือก</option>
                <option v-for="option in field.validation?.options ?? []" :key="option" :value="option">{{ option }}</option>
              </select>
              <input v-else-if="field.value_type === 'boolean'" v-model="values[field.field_key]" type="checkbox" v-bind="a11yError(field.field_key)">
              <input v-else-if="field.sensitive && field.value_type === 'text'" v-model="values[field.field_key]" :required="field.required" type="password" autocomplete="off" v-bind="a11yError(field.field_key)">
              <input v-else-if="field.sensitive && ['decimal', 'integer'].includes(field.value_type)" v-model.number="values[field.field_key]" :required="field.required" type="password" :inputmode="field.value_type === 'decimal' ? 'decimal' : 'numeric'" autocomplete="off" v-bind="a11yError(field.field_key)">
              <input v-else v-model="values[field.field_key]" :required="field.required" :type="['decimal', 'integer'].includes(field.value_type) ? 'number' : 'text'" :step="field.value_type === 'decimal' ? 'any' : undefined" v-bind="a11yError(field.field_key)">
            </label>
            <button class="form-submit" :disabled="!catalogAvailable || !selectedPrice">{{ checking ? 'กำลังตรวจสอบ…' : 'ตรวจสอบข้อมูล' }}</button>
          </fieldset>
          <p v-else class="disabled-note">ยังไม่มีข้อกำหนดข้อมูลที่เผยแพร่สำหรับแพ็กเกจนี้</p>
          <p v-if="result?.valid" class="form-success" role="status">ข้อมูลผ่านการตรวจสอบ</p>
          <ul v-if="errors" class="form-error" role="alert">
            <li v-for="(message, key) in errors" :id="errorId(key)" :key="key">{{ fieldLabel(key) }}: {{ message }}</li>
          </ul>
          <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
          <NuxtLink v-if="result?.valid && selectedPrice && catalogAvailable" class="button-secondary" :to="{ path: `/games/${id}/review`, query: { variant: variantId } }">
            ตรวจสอบรายการเติมเกม
          </NuxtLink>
          <p class="disabled-note">การเติมเกมและชำระเงินยังปิดอยู่ ไม่มีการสร้างคำสั่งซื้อ</p>
        </form>
        </div>
      </div>
  </section>
</template>

<style scoped>
.game-source-details { display:flex; flex-wrap:wrap; gap:8px 20px; margin:8px 0; padding:10px 12px; border:1px solid var(--border); border-radius:9px; background:var(--surface); overflow-wrap:anywhere; }
.game-source-details div { min-width:0; }
.game-source-details dt { color:var(--muted); font-size:12px; }
.game-source-details dd { margin:0; font-size:14px; font-weight:600; }
.game-server-label { display:block; }
.game-heading { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px 14px; padding:16px 18px; border:1px solid var(--border); border-radius:11px; background:var(--surface-soft); overflow-wrap:anywhere; }
.game-heading .page-title { margin:0; }
.game-heading .page-intro { margin-bottom:0; }
.guide-link { display:inline-flex; align-items:center; min-height:40px; }
.game-layout { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
.game-panel { min-width: 0; padding: 18px; border: 1px solid var(--border); border-radius: 11px; background: var(--surface); overflow-wrap: anywhere; }
fieldset { min-inline-size: 0; border: 0; padding: 0; margin: 0 0 12px; }
fieldset legend { font-weight: 600; }
.game-choice { display: flex; gap: 10px; align-items: center; padding: 11px 0; border-top: 1px solid var(--border); overflow-wrap: anywhere; }
.game-choice span:first-of-type { flex: 1; }
.form-field input:not([type='checkbox']), .form-field select { width: 100%; padding: 9px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); }
@media (max-width: 720px) { .game-layout { grid-template-columns: minmax(0, 1fr); } }

.game-market-hero { display:flex; align-items:center; min-height:246px; padding:26px 40px; margin:12px 0 16px; color:white; border-radius:12px; background:linear-gradient(90deg,#132a43 0%,rgb(19 42 67 / 92%) 38%,rgb(19 42 67 / 15%) 100%),url('/v49/fantasy-hero.webp') center / cover; }
.game-market-hero span { font-size:14px; font-weight:700; color:#d3e6f8; }
.game-market-hero h1 { margin:12px 0; font-size:clamp(28px,3.4vw,48px); line-height:1.2; font-weight:800; }
.game-market-hero p { margin:0 0 14px; color:#e0eaf4; }
.game-market-hero a { color:#d3e6f8; font-weight:700; font-size:14px; }
.game-picker-heading { display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; }
.game-picker-heading h2 { font-size:20px; font-weight:750; margin:0; }
.game-picker-heading a { font-size:13px; font-weight:700; color:var(--primary-text); }
.game-picker-rail { display:grid; grid-auto-flow:column; grid-auto-columns:132px; gap:12px; overflow-x:auto; padding:2px 1px 7px; scrollbar-width:thin; }
.game-picker-item { text-align:center; font-size:12px; color:var(--text); overflow-wrap:anywhere; }
.game-picker-art { display:grid; place-items:center; height:80px; padding:5px; margin-bottom:5px; border-radius:10px; background:var(--primary) url('/v49/signature-background.webp') center / cover; color:white; font-family:"SocialOne Hand",cursive; font-size:18px; font-weight:700; line-height:1; }
.game-picker-item[aria-current="page"] .game-picker-art { outline:2px solid var(--primary); outline-offset:-2px; }
.empty-picker-line { display:block; width:65%; height:8px; margin:7px auto; border-radius:4px; background:var(--surface-soft); }
.empty-heading-art { min-height:80px; }
.empty-game-panel { color:var(--muted); }
.empty-game-panel h3 { margin:12px 0 4px; color:var(--text); }
.empty-game-panel p { margin:0 0 10px; }
.game-layout { grid-template-columns:240px minmax(0,1fr); gap:12px; }
.game-steps, .game-workspace { border:1px solid var(--border); border-radius:10px; background:var(--surface); padding:16px; min-width:0; }
.game-steps { align-self:start; }
.game-steps h2 { font-size:16px; font-weight:750; margin:0 0 12px; }
.game-steps ol { margin:0; padding:0; list-style:none; counter-reset:step; }
.game-steps li { display:grid; grid-template-columns:30px minmax(0,1fr); column-gap:9px; margin:0 0 14px; counter-increment:step; }
.game-steps li::before { content:counter(step); grid-row:span 2; display:grid; place-items:center; width:30px; height:30px; border-radius:50%; background:var(--primary); color:white; font-weight:750; }
.game-steps small { color:var(--muted); }
.game-workspace .game-layout { display:grid; grid-template-columns:minmax(0,1fr); }
.game-workspace .game-panel { border:0; padding:8px 0; }
.game-workspace .game-heading { padding:12px; }
@media(max-width:720px) { .game-market-hero { min-height:190px; padding:18px; background-position:65% center; } .game-layout { grid-template-columns:minmax(0,1fr); } .game-steps { display:none; } .game-picker-rail { grid-auto-columns:112px; } .game-picker-art { height:64px; } }

.hero-links { display:flex; gap:18px; align-items:center; }
.hero-links span, .hero-links a { color:#d3e6f8; font-size:14px; font-weight:700; }
.game-heading { justify-content:flex-start; flex-wrap:nowrap; gap:12px; }
.game-heading-art { display:grid; place-items:center; width:150px; min-height:92px; flex:none; padding:8px; border-radius:9px; background:var(--primary) url('/v49/signature-background.webp') center / cover; color:white; text-align:center; font:700 20px 'SocialOne Hand',cursive; }
.game-heading .guide-link { min-height:32px; margin-top:6px; padding:4px 10px; font-size:13px; }
.game-activities { padding:14px 0; border-bottom:1px solid var(--border); }
.activity-heading { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:10px; }
.activity-heading h3 { margin:0; font-size:17px; }
.activity-heading p, .activity-empty { margin:2px 0 0; color:var(--muted); font-size:13px; }
.activity-rail { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(190px,100%),1fr)); gap:10px; }
.activity-card { display:block; position:relative; overflow:hidden; border:1px solid var(--border); border-radius:9px; color:white; }
.activity-card img { display:block; width:100%; aspect-ratio:16 / 9; object-fit:cover; }
.activity-card strong { position:absolute; inset:auto 0 0; padding:10px; background:linear-gradient(transparent,rgb(12 28 48 / 90%)); font-size:13px; }
@media(max-width:480px) { .game-heading-art { width:92px; min-height:66px; font-size:15px; } }
.availability-note { display:flex; flex-wrap:wrap; align-items:center; gap:8px; color:var(--muted); font-size:13px; }
.availability-note .button-secondary { min-height:32px; padding:4px 9px; }
.game-picker-art, .game-heading-art { position:relative; overflow:hidden; }
.game-picker-art img, .game-heading-art img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
.game-picker-art, .game-heading-art { background:var(--surface-soft); color:var(--primary-text); font-family:inherit; }
.game-picker-empty { margin:0; padding:14px; border:1px solid var(--border); border-radius:9px; background:var(--surface); color:var(--muted); font-size:14px; }
.game-market-hero { position:relative; overflow:hidden; }
.game-market-hero::after { content:""; position:absolute; inset:8px; border:1px solid #ffffff22; border-radius:9px; pointer-events:none; }
.game-picker-heading h2::before { content:"◆"; color:var(--primary); font-size:10px; margin-right:8px; vertical-align:middle; }
.activity-card { min-height:90px; background:var(--surface-soft); color:var(--text); }
.activity-card:has(img) { color:white; }
@media(max-width:720px) {
  .game-market-hero { min-height:230px; padding:18px; }
  .game-market-hero h1 { font-size:29px; }
  .game-picker-art { height:76px; }
  .game-picker-heading { margin-top:14px; }
}
</style>

<style scoped>
.breadcrumb a { color:var(--primary-text); font-weight:700; }
.game-market-hero { background:linear-gradient(90deg,#0d2440 0%,rgb(13 36 64 / 96%) 38%,rgb(13 36 64 / 8%) 100%),url('/v49/fantasy-hero.webp') center / cover; }
.game-market-hero h1 { font-size:clamp(28px,3.1vw,42px); }
.hero-kicker, .hero-links span, .hero-links a, .game-steps h2 { display:flex; align-items:center; gap:7px; }
.hero-kicker .store-icon, .hero-links .store-icon, .game-steps .store-icon { width:20px; height:20px; flex:none; }
.game-steps .store-icon { color:var(--primary-text); }
.game-picker-empty { min-height:80px; display:flex; align-items:center; gap:10px; padding:14px; }
.game-picker-empty .store-icon { width:24px; height:24px; color:var(--primary-text); flex:none; }
.empty-heading-art .store-icon { width:28px; height:28px; opacity:.65; }
.game-not-found { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding:12px; border:1px solid var(--border); border-radius:9px; color:var(--muted); background:var(--surface); }
.game-choice { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:10px; margin:6px 0; padding:10px; border:1px solid var(--border); border-radius:9px; cursor:pointer; }
.game-choice:has(input:checked) { border-color:var(--primary); background:var(--surface-soft); }
.game-choice-details { display:grid; gap:3px; min-width:0; }
.game-choice-details small { color:var(--muted); font-weight:400; }
.game-choice-price { color:var(--primary-text); text-align:right; }
.game-picker-art .store-icon, .game-heading-art .store-icon { width:24px; height:24px; }
@media(max-width:480px) { .game-choice { grid-template-columns:auto minmax(0,1fr); } .game-choice-price { grid-column:2; text-align:left; } }
@media(max-width:720px) { .game-market-hero h1 { font-size:29px; } .game-picker-empty { min-height:64px; } }
</style>
