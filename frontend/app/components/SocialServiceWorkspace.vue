<script setup lang="ts">
import { useCurrencyPrecision } from '~/composables/useCurrencyPrecision'
import { useCatalogAvailability } from "~/composables/useCatalogAvailability"
import MarketActivityLink from "~/components/MarketActivityLink.vue"
import { ApiRequestError } from "@socialone/api-client";
import { productArtwork, type ProductArtworkSource } from '~/utils/product-artwork';
import { asNuxtApiError } from '~/utils/nuxt-api-error';
import { socialQuantityBounds } from '~/utils/social-quantity';
const formatMinorUnits = useCurrencyPrecision()
const props = defineProps<{ serviceId?: string; embedded?: boolean }>();
const route = useRoute();
const selectedService = ref('');
const platformSelection = ref({name:typeof route.query.platform === 'string' ? route.query.platform : '', id:''});
const catalogPlatform = computed(() => platformSelection.value.id);
const platformFilterName = computed(() => platformSelection.value.name);
const referencePlatforms = ['Facebook','TikTok','Instagram','YouTube','X / Twitter','Shopee','Twitch','Kick','LINE','Discord','Traffic','Other'];
const catalogCategory = ref('');
const searchInput = ref('');
const catalogSearch = ref('');
const catalogPage = ref(1);
const { locale } = useI18n();
const localePath = useLocalePath();
const { $api } = useNuxtApp();
const copy = computed(() => locale.value === 'en' ? {
  social: 'Social media', crumb: 'Service details', title: 'Social service details', loading: 'Loading details…',
  missing: 'Published service not found', failed: 'Could not load service', retry: 'Try again',
  options: 'Choose a service option', step: 'Step', eta: 'Estimated delivery', terms: 'Service terms',
  none: 'No service options are available yet', request: 'Request details', quantity: 'Quantity',
  loadingFields: 'Loading required fields…', fieldError: 'Could not load required fields', verifying: 'Checking…',
  validate: 'Validate and preview price', valid: 'Details validated', price: 'Estimated price:',
  ordersClosed: 'Orders are disabled. No order is created and no payment is taken.',
  noPrice: 'No current price is available for this option', invalidPrice: 'Could not verify the details or current price',
  connection: 'Could not connect to the service',
} : {
  social: 'บริการโซเชียล', crumb: 'รายละเอียดบริการ', title: 'รายละเอียดบริการโซเชียล', loading: 'กำลังโหลดรายละเอียด…',
  missing: 'ไม่พบบริการที่เปิดเผย', failed: 'โหลดบริการไม่สำเร็จ', retry: 'ลองอีกครั้ง',
  options: 'เลือกรูปแบบบริการ', step: 'ขั้น', eta: 'เวลาประมาณการ', terms: 'ข้อกำหนดบริการ',
  none: 'ยังไม่มีรูปแบบที่พร้อมขาย', request: 'รายละเอียดคำขอ', quantity: 'จำนวน',
  loadingFields: 'กำลังโหลดข้อมูลที่ต้องกรอก…', fieldError: 'โหลดข้อกำหนดไม่สำเร็จ', verifying: 'กำลังตรวจสอบ…',
  validate: 'ตรวจข้อมูลและดูราคา', valid: 'ข้อมูลผ่านการตรวจสอบ', price: 'ราคาประมาณ:',
  ordersClosed: 'ส่งคำสั่งซื้อยังปิดอยู่ ไม่มีการสร้าง Order หรือหักเงิน',
  noPrice: 'ยังไม่มีราคาปัจจุบันสำหรับรูปแบบนี้', invalidPrice: 'ข้อมูลหรือราคาปัจจุบันยังตรวจสอบไม่ได้',
  connection: 'เชื่อมต่อระบบไม่ได้',
});
const requestView = computed(() => route.query.view === 'request');
const catalogFilters = computed(() => {
  const params = new URLSearchParams({page:String(catalogPage.value),pageSize:'50',sort:'name'});
  if (catalogPlatform.value) params.set('platform',catalogPlatform.value);
  if (catalogCategory.value) params.set('category',catalogCategory.value);
  if (catalogSearch.value) params.set('q',catalogSearch.value);
  return params.toString();
});
const {data: catalog, status: catalogStatus, error: catalogError, refresh: refreshCatalog} = await useAsyncData(
  () => 'social-workspace-catalog:' + catalogFilters.value + ':' + platformFilterName.value,
  () => platformFilterName.value && !catalogPlatform.value ? Promise.resolve({data: [], total: 0}) : $api.getJson<{data:Array<{id:string;name:string}>;total:number}>('v1/social/services?' + catalogFilters.value),
);
const {data: categories, error: categoriesError, refresh: refreshCategories} = await useAsyncData(
  'social-categories', () => $api.getJson<Array<{id:string;name:string}>>('v1/social/categories'),
);
watch(() => catalog.value?.data, rows => {
  if (props.embedded && rows && !rows.some(item => item.id === selectedService.value)) selectedService.value = rows[0]?.id ?? '';
}, {immediate:true});
const id = computed(() => props.serviceId || selectedService.value);
function filterChanged() { catalogPage.value = 1; }
function platformKey(name: string) {
  const key = name.trim().toLocaleLowerCase();
  return key === 'x' || key === 'twitter' ? 'x / twitter' : key === 'อื่น ๆ' ? 'other' : key;
}
function selectPlatform(name: string) {
  platformSelection.value = {name, id:platforms.value?.find(item => platformKey(item.name) === platformKey(name))?.id ?? ''};
  filterChanged();
  const query = {...route.query};
  if (name) query.platform = name;
  else delete query.platform;
  void navigateTo({query}, {replace:true});
}
function searchCatalog() { catalogPage.value = 1; catalogSearch.value = searchInput.value.trim(); }
function selectService(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  if (!value) return;
  if (props.embedded) selectedService.value = value;
  else void navigateTo(localePath({path:'/social/' + encodeURIComponent(value),query:{...route.query,view:'request'}}));
}
type Variant = {
  id: string;
  name: string;
  min_quantity?: number;
  max_quantity?: number;
  quantity_step?: number;
  conditions?: string;
  estimated_delivery?: string;
  fromCatalogPricesVariantId?: Array<{
    currency_code: string;
    retail_minor: string;
  }>;
};
type Service = ProductArtworkSource & {
  id: string;
  name: string;
  description?: string;
  fromSocialServiceDetailsProductId?: {
    platform_brand_id?: string;
    min_quantity: number;
    max_quantity: number;
  };
  fromCatalogProductVariantsProductId: Variant[];
};
type Field = {
  field_key: string;
  label: string;
  required: boolean;
  value_type?: string;
  sensitive?: boolean;
  validation?: { options?: string[] };
};
type Requirement = { fields?: Field[] } | Field[];
type Check = { valid: boolean; errors?: Record<string, string> };
type Price = { currency_code: string; retail_minor: string; quantity: string; price_basis_quantity: number };
const { data, status, error, refresh } = await useAsyncData<Service | null>(
  () => `social-detail:${id.value}`,
  () =>
    id.value ? $api.getJson<Service>(`v1/social/services/${encodeURIComponent(id.value)}`).catch(asNuxtApiError) : Promise.resolve(null),
  { watch: [id] },
);
const notPublished = computed(() => !props.embedded && error.value?.statusCode === 404);
const { data: platforms, error: platformsError, refresh: refreshPlatforms } = await useAsyncData<Array<{ id:string; name:string }>>('social-platforms', () => $api.getJson<Array<{ id:string; name:string }>>('v1/social/platforms'));
const platformOptions = computed(() => {
  const names = [...referencePlatforms];
  for (const item of platforms.value ?? []) {
    if (!names.some(name => platformKey(name) === platformKey(item.name))) names.push(item.name);
  }
  return names;
});
watch([() => route.query.platform, platforms], ([value]) => {
  const normalized = typeof value === 'string' ? value.trim().toLocaleLowerCase() : '';
  const match = platforms.value?.find(item => item.id.toLocaleLowerCase() === normalized || platformKey(item.name) === platformKey(normalized));
  const name = match?.name ?? platformOptions.value.find(item => platformKey(item) === platformKey(normalized)) ?? '';
  if (catalogPlatform.value !== (match?.id ?? '') || platformFilterName.value !== name) {
    platformSelection.value = {id:match?.id ?? '', name};
    filterChanged();
  }
}, {immediate:true});
const quantityBounds = computed(() => socialQuantityBounds(selectedVariant.value, data.value?.fromSocialServiceDetailsProductId?.max_quantity));
const platformName = computed(() => platforms.value?.find(p => p.id === data.value?.fromSocialServiceDetailsProductId?.platform_brand_id)?.name);
const selected = ref("");
watch(
  data,
  (value) => {
    if (value && !value.fromCatalogProductVariantsProductId.some((variant) => variant.id === selected.value))
      selected.value = value.fromCatalogProductVariantsProductId[0]?.id ?? "";
  },
  { immediate: true },
);
const {
  data: requirements,
  status: reqStatus,
  error: reqError,
  refresh: refreshRequirements,
} = await useAsyncData<Requirement>(
  () => `social-inputs:${selected.value}`,
  () =>
    selected.value
      ? $api.getJson<Requirement>(
          `v1/social/variants/${encodeURIComponent(selected.value)}/input-requirements`,
        )
      : Promise.resolve({ fields: [] }),
  { watch: [selected] },
);
const platformIcons: Record<string, string> = {
  all: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  facebook: 'M15 22v-9h3l1-4h-4V7c0-1 .5-2 2-2h2V2h-3c-4 0-6 2-6 6v1H7v4h3v9',
  tiktok: 'M14 3v13a4 4 0 1 1-4-4 M14 3c0 4 3 6 7 6',
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M17.5 6.5h.01',
  youtube: 'M5 5h14c2 0 3 2 3 4v6c0 2-1 4-3 4H5c-2 0-3-2-3-4V9c0-2 1-4 3-4z M10 9l5 3-5 3z',
  'x / twitter': 'M4 3l16 18h-4L2 3h4z M20 3 4 21',
  shopee: 'M5 8h14l2 13H3z M8 9V7a4 4 0 0 1 8 0v2 M15 13c-1-2-6-2-6 0 0 3 6 1 6 4 0 2-5 3-7 1',
  twitch: 'M4 3h17v12l-5 5h-5l-3 3v-3H4z M10 7v6 M16 7v6',
  kick: 'M4 3h5v8l6-8h6l-8 10 8 8h-6l-6-7v7H4z',
  line: 'M12 3c6 0 10 4 10 9s-5 8-10 8l-4 2v-3c-4-1-6-4-6-7 0-5 4-9 10-9z M8 11h.01 M12 11h.01 M16 11h.01',
  discord: 'M7 5l3 2h4l3-2 4 12-5 3-2-3h-4l-2 3-5-3z M9 12h.01 M15 12h.01',
  traffic: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M2 12h20 M12 2c5 5 5 15 0 20-5-5-5-15 0-20z',
  other: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 7v10 M7 12h10',
}
function platformIcon(name: string) { return platformIcons[name.trim().toLocaleLowerCase()] ?? platformIcons.other }
// Saved links live only in this workspace instance and are never sent until the form is submitted.
const savedLinks = ref<string[]>([])
function isLinkField(field: Field) {
  return !field.sensitive && (!field.value_type || ['text', 'url'].includes(field.value_type)) &&
    /^(?:url|link|content_url|target_url|post_url|profile_url|content_link)$/iu.test(field.field_key)
}
function validLink(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try { const url = new URL(value.trim()); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password }
  catch { return false }
}
function saveLink(key: string) {
  const value = values.value[key]
  if (!validLink(value)) return
  const link = value.trim()
  if (!savedLinks.value.includes(link)) savedLinks.value.push(link)
}
const fields = computed(() =>
  Array.isArray(requirements.value)
    ? requirements.value
    : (requirements.value?.fields ?? []),
);
const values = ref<Record<string, string | number | boolean>>({});
const quantity = ref("1");
const validation = ref<Check | null>(null);
const price = ref<Price | null>(null);
const formError = ref("");
const busy = ref(false);
const ready = ref(false);
const failureNotice = ref<HTMLParagraphElement>();
onMounted(() => { ready.value = true; });
const selectedVariant = computed(() => !props.embedded && (status.value !== 'success' || data.value?.id !== id.value)
  ? undefined : data.value?.fromCatalogProductVariantsProductId.find((variant) => variant.id === selected.value));
function clearPreview() {
  validation.value = null;
  price.value = null;
  formError.value = "";
}
watch(selected, () => {
  values.value = {};
  quantity.value = String(selectedVariant.value?.min_quantity ?? 1);
  clearPreview();
}, { immediate: true });
watch([quantity, values], clearPreview, { deep: true });
function money(x: Price) {
  return formatMinorUnits(x.retail_minor, x.currency_code);
}
async function validateAndPreview() {
  if (!ready.value || !catalogAvailable.value || busy.value || !selected.value || reqStatus.value !== "success") return;
  const trigger = document.activeElement;
  const variantId = selected.value;
  const currency = selectedVariant.value?.fromCatalogPricesVariantId?.[0]?.currency_code;
  const submittedQuantity = String(quantity.value);
  const snapshotValues = () => Object.fromEntries(fields.value
    .filter(field => field.value_type === 'boolean' || values.value[field.field_key] !== undefined)
    .map(field => [field.field_key, values.value[field.field_key] ?? false]));
  const submittedValues = snapshotValues();
  const current = () => variantId === selected.value && submittedQuantity === String(quantity.value)
    && currency === selectedVariant.value?.fromCatalogPricesVariantId?.[0]?.currency_code
    && JSON.stringify(submittedValues) === JSON.stringify(snapshotValues());
  busy.value = true;
  clearPreview();
  try {
    const result = await $api.postJson<
      { quantity: string; values: Record<string, unknown> },
      Check
    >(
      `v1/social/variants/${encodeURIComponent(variantId)}/input-validation`,
      { quantity: submittedQuantity, values: submittedValues },
    );
    if (!current()) return;
    validation.value = result;
    if (result.valid && !currency) {
      formError.value = copy.value.noPrice;
    } else if (result.valid && currency) {
      const quote = await $api.postJson<
        { quantity: string; currency_code: string },
        Price
      >(
        `v1/social/variants/${encodeURIComponent(variantId)}/price-preview`,
        { quantity: submittedQuantity, currency_code: currency },
      );
      if (!current()) return;
      if (quote?.quantity !== submittedQuantity || quote.currency_code !== currency
        || typeof quote.retail_minor !== 'string' || !/^\d{1,30}$/u.test(quote.retail_minor)
        || !Number.isSafeInteger(quote.price_basis_quantity) || quote.price_basis_quantity < 1) {
        formError.value = copy.value.invalidPrice;
      } else price.value = quote;
    }
  } catch (e) {
    if (current()) formError.value =
      e instanceof ApiRequestError
        ? copy.value.invalidPrice
        : copy.value.connection;
  } finally {
    busy.value = false;
    if (formError.value) {
      await nextTick();
      if (document.activeElement === document.body || document.activeElement === trigger) {
        failureNotice.value?.focus();
      }
    }
  }
}
const { available: catalogAvailable, message: availabilityMessage, canRetry: canRetryAvailability, retry: retryAvailability } = useCatalogAvailability(() => selectedVariant.value?.id ?? "")
const { locale: availabilityLocale } = useI18n()
const useEnglishAvailability = computed(() => availabilityLocale.value === 'en')
</script>
<template>
  <section class="page-wrap" :lang="locale">
    <p v-if="embedded" class="breadcrumb"><NuxtLink :to="localePath('/')">SocialOne</NuxtLink> / {{ copy.social }} / {{ locale === 'en' ? 'Service catalog' : 'แค็ตตาล็อกบริการ' }}</p>
    <p v-if="!embedded" class="breadcrumb"><NuxtLink :to="localePath('/')">SocialOne</NuxtLink> / <NuxtLink :to="localePath('/social')">{{ copy.social }}</NuxtLink> / {{ copy.crumb }}</p>
    <MarketActivityLink v-if="embedded" code="SOCIAL_SERVICES" />
    <header v-if="!embedded" class="v49-heading"><span class="v49-heading-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5z M3 12l9 5 9-5 M3 16l9 5 9-5"/></svg></span><div><h1 class="page-title" tabindex="-1">{{ requestView ? (locale === 'en' ? 'Service request' : 'แบบฟอร์มคำขอบริการ') : (locale === 'en' ? 'Service detail' : 'รายละเอียดบริการ') }}</h1><p>{{ requestView ? 'Service Request' : 'Service Detail' }}</p></div></header>
    <header class="workspace-title">
      <component :is="embedded ? 'h1' : 'h2'"><StoreIcon name="layers" /> {{ locale === 'en' ? 'Social services' : 'บริการโซเชียล' }}</component>
      <div class="workspace-title-actions"><span class="trial-label">{{ locale === 'en' ? 'Trial' : 'ทดลอง' }}</span><NuxtLink :to="localePath('/social/history')" class="button-secondary"><StoreIcon name="orders" />{{ locale === 'en' ? 'History' : 'ประวัติ' }}</NuxtLink></div>
    </header>
    <div class="workspace-box">
      <div class="workspace-main">
        <fieldset class="platform-field" :disabled="!ready || busy">
          <legend>{{ locale === 'en' ? 'Platform' : 'แพลตฟอร์ม' }}</legend>
          <div class="platform-grid">
            <button type="button" :aria-pressed="!platformFilterName" @click="selectPlatform('')"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="platformIcons.all" /></svg></span>{{ locale === 'en' ? 'All' : 'ทั้งหมด' }}</button>
            <button v-for="platform in platformOptions" :key="platform" type="button" :aria-pressed="platformKey(platformFilterName) === platformKey(platform)" @click="selectPlatform(platform)"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="platformIcon(platform) || platformIcons.other" /></svg></span>{{ platform === 'Other' && locale !== 'en' ? 'อื่น ๆ' : platform }}</button>
          </div>
        </fieldset>
        <form class="workspace-search" @submit.prevent="searchCatalog">
          <button class="workspace-search-icon" type="submit" :disabled="!ready" :aria-label="locale === 'en' ? 'Search' : 'ค้นหา'"><StoreIcon name="search" /></button>
          <input v-model="searchInput" type="search" maxlength="120" :placeholder="locale === 'en' ? 'Search services / code' : 'ค้นหาบริการ / รหัส'" :aria-label="locale === 'en' ? 'Search services' : 'ค้นหาบริการ'" :disabled="!ready">
          <button class="button-secondary search-clear" type="button" :disabled="!ready || (!searchInput && !catalogSearch)" @click="searchInput = ''; searchCatalog()">{{ locale === 'en' ? 'Clear' : 'ล้าง' }}</button>
        </form>
        <div v-if="catalogError || categoriesError" class="state-panel error-panel" role="alert">
          {{ copy.failed }} <button type="button" class="button-secondary" @click="refreshCatalog(); refreshCategories()">{{ copy.retry }}</button>
        </div>
        <div v-if="platformsError" class="state-panel error-panel" role="alert">
          {{ copy.failed }} <button type="button" class="button-secondary" @click="refreshPlatforms()">{{ copy.retry }}</button>
        </div>
        <div class="workspace-selectors">
          <label>{{ locale === 'en' ? 'Service category' : 'หมวดหมู่บริการ' }}
            <select v-model="catalogCategory" :disabled="!ready" @change="filterChanged">
              <option value="">{{ locale === 'en' ? 'All categories' : 'ทุกหมวดหมู่' }}</option>
              <option v-for="category in categories ?? []" :key="category.id" :value="category.id">{{ category.name }}</option>
            </select>
          </label>
          <label>{{ locale === 'en' ? 'Service' : 'บริการ' }}
            <select :value="id" :disabled="!ready || catalogStatus === 'pending'" @change="selectService">
              <option v-if="!catalog?.data.some(item => item.id === id)" :value="id">{{ data?.name ?? (locale === 'en' ? 'Choose service' : 'เลือกบริการ') }}</option>
              <option v-for="item in catalog?.data ?? []" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
          </label>
        </div>
        <nav v-if="(catalog?.total ?? 0) > 50" class="catalog-pages" :aria-label="locale === 'en' ? 'Service pages' : 'หน้าบริการ'">
          <button type="button" :aria-label="locale === 'en' ? 'Previous' : 'ก่อนหน้า'" :disabled="catalogPage <= 1" @click="catalogPage--">‹</button>
          <span>{{ catalogPage }}</span>
          <button type="button" :aria-label="locale === 'en' ? 'Next' : 'ถัดไป'" :disabled="catalogPage * 50 >= (catalog?.total ?? 0)" @click="catalogPage++">›</button>
        </nav>
        <p v-if="status === 'pending'" class="state-panel" role="status">{{ copy.loading }}</p>
        <div v-else-if="error && !notPublished" class="state-panel error-panel" role="alert">
          {{ copy.failed }} <button type="button" class="button-secondary" @click="refresh()">{{ copy.retry }}</button>
        </div>
        <template v-else-if="data && id && (embedded || (status === 'success' && data.id === id))">
          <label v-if="data.fromCatalogProductVariantsProductId.length > 1" class="workspace-variant">{{ copy.options }}
            <select v-model="selected" :disabled="!ready || busy">
              <option v-for="variant in data.fromCatalogProductVariantsProductId" :key="variant.id" :value="variant.id">{{ variant.name }}</option>
            </select>
          </label>
          <form v-if="selected" id="social-workspace-request" class="workspace-form" @submit.prevent="validateAndPreview">
            <div v-if="reqStatus === 'pending'" class="state-panel" role="status">{{ copy.loadingFields }}</div>
            <div v-else-if="reqError" class="state-panel error-panel" role="alert">
              {{ copy.fieldError }} <button type="button" class="button-secondary" @click="refreshRequirements()">{{ copy.retry }}</button>
            </div>
            <template v-for="field in fields" :key="field.field_key">
            <label class="workspace-field">{{ field.label }}
              <select v-if="field.value_type === 'select'" v-model="values[field.field_key]" :required="field.required" :disabled="!ready || busy">
              <option value="">{{ locale === 'en' ? 'Select' : 'เลือก' }}</option>
              <option v-for="option in field.validation?.options ?? []" :key="option" :value="option">{{ option }}</option>
            </select>
            <input v-else-if="field.value_type === 'boolean'" v-model="values[field.field_key]" type="checkbox" :disabled="!ready || busy">
            <input v-else-if="field.sensitive && ['integer', 'decimal'].includes(field.value_type ?? '')" v-model.number="values[field.field_key]" type="password" :inputmode="field.value_type === 'decimal' ? 'decimal' : 'numeric'" autocomplete="off" :required="field.required" :disabled="!ready || busy">
            <input v-else v-model="values[field.field_key]" :required="field.required" :disabled="!ready || busy" :type="field.sensitive ? 'password' : ['integer', 'decimal'].includes(field.value_type ?? '') ? 'number' : 'text'" :step="field.value_type === 'decimal' ? 'any' : undefined" :autocomplete="field.sensitive ? 'off' : undefined" :placeholder="isLinkField(field) ? 'https://...' : undefined">
            </label>
            <div v-if="isLinkField(field)" class="saved-links">
              <div class="saved-links-head"><strong>{{ locale === 'en' ? 'Saved links' : 'ลิงก์ที่บันทึก' }}</strong>
                <button type="button" class="button-secondary" :disabled="!ready || busy || !validLink(values[field.field_key])" @click="saveLink(field.field_key)">{{ locale === 'en' ? 'Save link' : 'บันทึกลิงก์' }}</button>
              </div>
              <p v-if="!savedLinks.length">{{ locale === 'en' ? 'Links are available during this visit.' : 'บันทึกลิงก์ไว้ใช้ระหว่างการเข้าชมนี้' }}</p>
              <ul v-else><li v-for="link in savedLinks" :key="link">
                <button type="button" :disabled="!ready || busy" @click="values[field.field_key] = link">{{ link }}</button>
                <button type="button" :disabled="!ready || busy" :aria-label="locale === 'en' ? 'Remove link' : 'ลบลิงก์'" @click="savedLinks = savedLinks.filter(item => item !== link)">×</button>
              </li></ul>
            </div>
            </template>
            <label class="workspace-field">{{ copy.quantity }}
              <input v-model="quantity" type="number" :min="quantityBounds.min" :max="quantityBounds.max" :step="quantityBounds.step" :disabled="!ready || busy" required>
            </label>
            <p v-if="validation?.valid" class="form-success">{{ copy.valid }}</p>
            <ul v-if="validation?.errors" class="form-error" role="alert"><li v-for="(text,key) in validation.errors" :key="key">{{ key }}: {{ text }}</li></ul>
            <p v-if="price" class="price-result" role="status">{{ copy.price }} <strong>{{ money(price) }}</strong></p>
            <p v-if="formError" ref="failureNotice" class="form-error" role="alert" tabindex="-1">{{ formError }}</p>
            <p class="disabled-note">{{ copy.ordersClosed }}</p>
          </form>
          <p v-else class="disabled-note">{{ copy.none }}</p>
          <p v-if="data.description" class="workspace-description">{{ data.description }}</p>
          <p v-if="selectedVariant?.conditions" class="variant-conditions"><strong>{{ copy.terms }}</strong> {{ selectedVariant.conditions }}</p>
        </template>
        <template v-else-if="!id || notPublished">
          <p class="empty-workspace-note" role="status">{{ notPublished ? copy.missing : copy.none }}</p>
          <div v-if="(embedded && catalogStatus === 'success' && !catalogError && !error) || notPublished" class="workspace-form empty-workspace">
            <label class="workspace-field">{{ locale === 'en' ? 'Content link' : 'ลิงก์คอนเทนต์' }}
              <input type="url" placeholder="https://..." disabled>
            </label>
            <div class="saved-links">
              <div class="saved-links-head"><strong>{{ locale === 'en' ? 'Saved links' : 'ลิงก์ที่บันทึก' }}</strong>
                <button type="button" class="button-secondary" disabled>{{ locale === 'en' ? 'Save link' : 'บันทึกลิงก์' }}</button>
              </div>
              <p>{{ locale === 'en' ? 'Choose a published service to enter details.' : 'เลือกบริการที่เผยแพร่เพื่อกรอกข้อมูล' }}</p>
            </div>
            <label class="workspace-field">{{ copy.quantity }}
              <input type="number" :placeholder="locale === 'en' ? 'Select a service first' : 'เลือกบริการก่อน'" disabled>
            </label>
          </div>
        </template>
      </div>
              <aside class="workspace-summary">
          <header class="summary-heading"><h3>{{ locale === 'en' ? 'Request summary' : 'สรุปรายการ' }}</h3><small>{{ platformName || platformFilterName || (locale === 'en' ? 'All platforms' : 'ไม่จำกัดแพลตฟอร์ม') }}</small></header>
<img v-if="data?.id === id && (embedded || status === 'success') && productArtwork(data)" class="service-artwork" :src="productArtwork(data)" alt="" loading="lazy">
          <dl>
            <div><dt>{{ locale === 'en' ? 'Service' : 'บริการ' }}</dt><dd>{{ selectedVariant?.name || '—' }}</dd></div>
            <div><dt>{{ locale === 'en' ? 'Published price' : 'ราคาที่เผยแพร่' }}</dt><dd>{{ selectedVariant?.fromCatalogPricesVariantId?.[0] ? formatMinorUnits(selectedVariant.fromCatalogPricesVariantId[0].retail_minor, selectedVariant.fromCatalogPricesVariantId[0].currency_code) : '—' }}</dd></div>
            <div><dt>{{ copy.quantity }}</dt><dd>{{ selectedVariant ? quantity : '—' }}</dd></div>
            <div><dt>{{ locale === 'en' ? 'Links' : 'ลิงก์' }}</dt><dd>{{ fields.filter(field => isLinkField(field) && validLink(values[field.field_key])).length }}</dd></div>
            <div><dt>{{ copy.eta }}</dt><dd>{{ selectedVariant?.estimated_delivery || '—' }}</dd></div>
          </dl>
          <div class="summary-total"><strong>{{ locale === 'en' ? 'Estimated total' : 'ยอดประมาณ' }}</strong><b>{{ price ? money(price) : '—' }}</b></div>
<p v-if="availabilityMessage" class="availability-note" role="status">{{ availabilityMessage }}
            <button v-if="canRetryAvailability" type="button" class="button-secondary" @click="retryAvailability()">{{ useEnglishAvailability ? 'Check again' : 'ตรวจสอบอีกครั้ง' }}</button>
          </p>
          <button type="submit" form="social-workspace-request" class="workspace-submit" :disabled="!selectedVariant || !catalogAvailable || !ready || busy || reqStatus !== 'success'">{{ busy ? copy.verifying : copy.validate }}</button>
      </aside>
    </div>
  </section>
</template>
<style scoped>
.page-intro { overflow-wrap: anywhere; }
.social-layout {
  display: grid;
  grid-template-columns: minmax(220px, 0.8fr) minmax(0, 1.2fr);
  gap: 14px;
  margin-top: 18px;
}
.variant-panel,
.input-panel {
  min-width: 0;
  overflow-wrap: anywhere;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 11px;
  background: var(--surface);
}
.variant-terms { margin: 12px 0 0; padding: 12px; border-radius: 8px; background: var(--surface-soft); }
.variant-terms dt { font-weight: 750; }
.variant-terms dd { margin: 2px 0 8px; white-space: pre-line; }
.variant-choice {
  display: flex;
  gap: 9px;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid var(--border);
}
.variant-choice span {
  display: grid;
  gap: 4px;
}
.variant-choice small {
  color: var(--muted);
}
.input-panel .form-field input {
  width: 100%;
  height: 40px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
}
.price-result {
  padding: 12px;
  background: var(--surface-soft);
  border-radius: 8px;
}
.form-error {
  color: #b42318;
}
.form-success {
  color: #176b45;
}
:global(.dark) .form-error { color: #ffb4ab; }
:global(.dark) .form-success { color: #a5e8c9; }
@media (max-width: 720px) {
  .social-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

.v49-heading { display:flex; align-items:center; gap:12px; min-height:78px; margin:10px 0; padding:14px 16px; border:1px solid var(--border); border-radius:9px; background:var(--surface-soft); }
.v49-heading-icon { display:grid; place-items:center; width:34px; height:34px; border:1px solid var(--border); border-radius:8px; color:var(--primary-text); background:var(--surface); flex:none; }
.v49-heading-icon svg { width:20px; height:20px; }
.v49-heading .page-title { margin:0; font-size:clamp(20px,2vw,27px); line-height:1.25; }
.v49-heading p { margin:3px 0 0; font-size:13px; color:var(--muted); }
.service-name { display:flex; justify-content:space-between; align-items:center; gap:8px; margin:12px 0; }
.service-name h2 { margin:0; }
.social-layout { grid-template-columns:minmax(0,2.3fr) minmax(260px,1fr); gap:12px; align-items:start; }
.variant-panel, .input-panel { border-radius:9px; padding:14px; }
.variant-choice { border:1px solid var(--border); border-radius:7px; margin:6px 0; padding:9px; background:var(--surface-soft); }
.variant-choice:has(input:checked) { border-color:var(--primary); }
.input-panel .form-field { display:grid; gap:5px; margin:10px 0; }
@media(max-width:720px) { .social-layout { grid-template-columns:minmax(0,1fr); } }

.service-summary { grid-column:2; grid-row:1 / span 2; padding:14px; border:1px solid var(--border); border-radius:9px; background:var(--surface); }
.service-summary h2 { font-size:18px; margin:0 0 10px; }
.service-summary dl { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:0; }
.service-summary dt { color:var(--muted); }
.service-summary dd { margin:0; text-align:end; font-weight:650; overflow-wrap:anywhere; }
@media(max-width:720px) { .service-summary { grid-column:auto; grid-row:auto; } }

.workspace-title { display:flex; justify-content:space-between; align-items:center; gap:8px; margin:12px 0; }
.workspace-title :is(h1,h2) { font-size:24px; margin:0; }
.workspace-box { display:grid; grid-template-columns:minmax(0,1fr) minmax(220px,25%); align-items:start; gap:16px; padding:18px; border:1px solid var(--border); border-radius:11px; background:var(--surface); }
.workspace-main { min-width:0; }
.platform-field { border:0; padding:0; margin:0; min-width:0; }
.platform-field legend, .workspace-field, .workspace-selectors label, .workspace-variant { font-weight:700; font-size:14px; }
.platform-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; margin-top:6px; }
.platform-grid button { display:flex; align-items:center; gap:7px; text-align:start; min-width:0; min-height:40px; padding:5px 8px; border:1px solid var(--border); border-radius:7px; background:var(--surface-soft); font-size:13px; font-weight:700; overflow-wrap:anywhere; }
.platform-grid button span { display:grid; place-items:center; flex:none; width:25px; height:25px; border:1px solid var(--border); border-radius:6px; background:var(--surface); color:var(--primary-text); }
.platform-grid button[aria-pressed=true] { border-color:var(--primary); color:var(--primary-text); }
.workspace-search { display:flex; gap:6px; margin:12px 0; padding:4px; background:var(--surface-soft); border:1px solid var(--border); border-radius:7px; }
.workspace-search input { flex:1; min-width:0; padding:6px; border:0; background:transparent; color:var(--text); }
.workspace-selectors { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,3fr); gap:10px; border-bottom:1px solid var(--border); padding-bottom:12px; }
.workspace-selectors label, .workspace-field, .workspace-variant { display:grid; gap:5px; }
.workspace-selectors select, .workspace-variant select, .workspace-field input { width:100%; min-width:0; min-height:38px; padding:6px 9px; border:1px solid var(--border); border-radius:7px; background:var(--surface); color:var(--text); font-weight:400; }
.workspace-form, .workspace-variant, .workspace-description { margin-top:14px; }
.workspace-field { margin:12px 0; }
.workspace-summary { padding:12px; border:1px solid var(--border); border-radius:9px; background:var(--surface); overflow-wrap:anywhere; }
.workspace-summary h3 { margin:0 0 8px; padding-bottom:8px; border-bottom:1px solid var(--border); font-size:17px; }
.workspace-summary dl { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; margin:0; font-size:14px; }
.workspace-summary dt { color:var(--muted); }
.workspace-summary dd { margin:0; text-align:end; font-weight:700; }
.workspace-submit { width:100%; margin-top:12px; padding:9px 14px; border:1px solid var(--primary); border-radius:7px; background:var(--primary); color:white; font-weight:700; }
.catalog-pages { display:flex; justify-content:end; gap:10px; margin:8px 0; }
@media(max-width:760px) { .workspace-box { grid-template-columns:minmax(0,1fr); padding:12px; } .platform-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; } .workspace-selectors { grid-template-columns:minmax(0,1fr); } }

.workspace-box { grid-template-columns:minmax(0,1fr) minmax(230px,20%); }
.workspace-search-icon { display:grid; place-items:center; border:0; background:transparent; color:var(--muted); padding:0 4px; }
.workspace-search .search-clear { min-height:30px; padding:3px 9px; }
.workspace-field input { min-height:36px; }
.workspace-summary dl { gap:5px 8px; }
.workspace-description, .variant-conditions { color:var(--muted); font-size:14px; }
@media(max-width:760px) { .workspace-box { grid-template-columns:minmax(0,1fr); } }
.platform-grid svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.platform-grid button[aria-pressed=true] { background:var(--surface-soft); box-shadow:inset 0 0 0 1px var(--primary); }
.workspace-field { margin:12px 0; }
.saved-links { border:1px solid var(--border); border-radius:10px; padding:14px; margin:16px 0; background:var(--surface); }
.saved-links-head { display:flex; justify-content:space-between; align-items:center; gap:8px; }
.saved-links p { color:var(--muted); font-size:13px; margin:8px 0 0; }
.saved-links ul { list-style:none; padding:0; margin:8px 0 0; }
.saved-links li { display:flex; gap:8px; justify-content:space-between; border-top:1px solid var(--border); padding:6px 0; }
.saved-links li button { min-width:0; border:0; background:transparent; color:var(--primary-text); text-align:start; overflow-wrap:anywhere; }
.availability-note { display:flex; flex-wrap:wrap; align-items:center; gap:8px; color:var(--muted); font-size:13px; }
.availability-note .button-secondary { min-height:32px; padding:4px 9px; }
.empty-workspace-note { margin:12px 0 0; color:var(--muted); font-size:14px; }
.workspace-summary dl { display:block; }
.workspace-summary dl > div { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; padding:4px 0; }
</style>

<style scoped>
.service-artwork { display:block; width:100%; aspect-ratio:16 / 9; object-fit:cover; border-radius:8px; margin-bottom:10px; }
</style>

<style scoped>
.v49-heading h1, .workspace-title h1, .workspace-title h2 { font-weight:750; }
.workspace-title-actions { display:flex; align-items:center; gap:6px; }
.workspace-title-actions .button-secondary { display:inline-flex; align-items:center; gap:5px; }
.workspace-title-actions .store-icon { width:17px; height:17px; }
.trial-label { border:1px solid var(--border); border-radius:6px; padding:4px 7px; color:var(--primary-text); font-size:12px; font-weight:700; background:var(--surface-soft); }
@media(max-width:760px) {
  .platform-grid button { gap:4px; padding:5px 4px; min-height:40px; font-size:12px; overflow-wrap:normal; white-space:nowrap; }
  .platform-grid button span { width:20px; height:20px; }
  .platform-grid svg { width:16px; height:16px; }
  .workspace-title { gap:6px; }
}
</style>

<style scoped>
.summary-heading { display:flex; align-items:baseline; justify-content:space-between; gap:6px; margin-bottom:6px; padding-bottom:8px; border-bottom:1px solid var(--border); }
.summary-heading h3 { margin:0; padding:0; border:0; font-weight:750; }
.summary-heading small { color:var(--muted); font-size:11px; text-align:end; }
.workspace-summary dl > div { padding:3px 0; }
.summary-total { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:8px; padding:10px 0 2px; border-top:1px solid var(--border); }
.summary-total b { font-size:20px; color:var(--primary-text); }
</style>
