<script setup lang="ts">
import { blockerLabel } from '../../../utils/catalog-readiness'
import AdminInitialPrice from '~/components/AdminInitialPrice.vue'
import AdminWorkspace from "~/components/AdminWorkspace.vue"
import { ApiRequestError } from '@socialone/api-client'
import { asNuxtApiError } from '../../../utils/nuxt-api-error'
import { productArtwork } from '../../../utils/product-artwork'
type ArtworkOption = { asset_id: string; artwork_url: string; alt_text: string | null }
type ArtworkFields = {
  artwork_options?: ArtworkOption[]
  fromCatalogProductImagesProductId?: Array<{ asset_id: string; is_primary: boolean }>
}
type Variant = { id: string; sku: string; name: string; quantity: string; status: string; fulfillment_mode: string }
type AdminProduct = { id: string; name: string; slug: string; description: string | null; product_type: string; status: string; canonical_id: string; row_version: number; fromCatalogProductVariantsProductId: Variant[]; fromCatalogProductCategoriesProductId: Array<{ category_id: string }> }
const route = useRoute()
const { locale } = useI18n()
const copy = computed(() => locale.value === 'en' ? {
  intro: 'Edit the draft and check its readiness before publishing.',
  loading: 'Loading product…',
  signIn: 'Sign in to manage the catalog.',
  denied: 'Your account cannot manage the catalog.',
  missing: 'Product not found.',
  loadFailed: 'Could not load the product.',
  reload: 'Reload latest data',
  retry: 'Try again',
  draftOnly: 'Only drafts can be edited here to protect published content.',
  saving: 'Saving…',
  save: 'Save draft',
  discard: 'Discard changes',
  discarded: 'Changes discarded.',
  saved: 'Product details saved.',
  saveUnconfirmed: 'Could not confirm the save. Reload the latest data before editing again.',
  changed: 'The product has changed. Reload the latest data.',
  saveFailed: 'Could not save the product. Check the details and your permissions.',
  artwork: 'Primary storefront image',
  unavailable: 'The current primary image is unavailable for the storefront.',
  unset: 'No primary image selected.',
  noImages: 'No images have cleared rights checks for storefront use.',
  image: 'Image ',
  current: 'Current primary image',
  selectImage: 'Set as primary image',
  draftImage: 'You can change the primary image only while the product is a draft.',
  unsaved: 'Save or discard your changes before selecting a primary image.',
  imageSaved: 'Primary image saved.',
  imageUnconfirmed: 'Could not confirm the primary image. Reload the latest data before selecting again.',
  readiness: 'Publication readiness',
  source: 'Based on the saved product details.',
  checking: 'Checking publication readiness…',
  checkFailed: 'Could not check publication readiness.',
  retryCheck: 'Retry check',
  ready: 'Ready to publish.',
  blocked: 'Not ready to publish.',
  recheck: 'Check again',
  publish: 'Publish product',
  revert: 'Return to draft',
  confirmPublish: 'Publish this product on the storefront?',
  confirmRevert: 'Remove this product from the storefront and return it to draft?',
  published: 'Product published.',
  reverted: 'Product returned to draft.',
  checkStatus: 'Reload the latest data to verify the publication status before trying again.',
  publishFailed: 'Could not change the publication status. Check the latest requirements.',
  title: 'Manage product',
  name: 'Product name',
  details: 'Description',
} : {
  intro: 'แก้ไขฉบับร่างและตรวจความพร้อมก่อนเผยแพร่',
  loading: 'กำลังโหลดสินค้า…',
  signIn: 'เข้าสู่ระบบเพื่อจัดการ Catalog',
  denied: 'บัญชีนี้ไม่มีสิทธิ์จัดการ Catalog',
  missing: 'ไม่พบสินค้า',
  loadFailed: 'โหลดสินค้าไม่สำเร็จ',
  reload: 'โหลดข้อมูลล่าสุด',
  retry: 'ลองอีกครั้ง',
  draftOnly: 'แก้ไขผ่านหน้านี้เปิดเฉพาะ draft เพื่อป้องกันการเปลี่ยนข้อมูลที่เผยแพร่',
  saving: 'กำลังบันทึก…',
  save: 'บันทึก Draft',
  discard: 'ยกเลิกการแก้ไข',
  discarded: 'ยกเลิกการแก้ไขแล้ว',
  saved: 'บันทึกรายละเอียดสินค้าแล้ว',
  saveUnconfirmed: 'ยังยืนยันผลการบันทึกไม่ได้ กรุณาโหลดข้อมูลล่าสุดก่อนแก้ไขอีกครั้ง',
  changed: 'ข้อมูลถูกแก้ไขพร้อมกัน กรุณาโหลดใหม่',
  saveFailed: 'บันทึกไม่สำเร็จ กรุณาตรวจสอบข้อมูลและสิทธิ์',
  artwork: 'รูปหลักบนหน้าร้าน',
  unavailable: 'รูปหลักเดิมไม่พร้อมแสดงบนหน้าร้าน',
  unset: 'ยังไม่ได้กำหนดรูปหลัก',
  noImages: 'ยังไม่มีรูปที่ผ่านการตรวจสิทธิ์และพร้อมแสดงบนหน้าร้าน',
  image: 'ภาพที่ ',
  current: 'รูปหลักปัจจุบัน',
  selectImage: 'ใช้เป็นรูปหลัก',
  draftImage: 'เปลี่ยนรูปหลักได้เมื่อสินค้าเป็นฉบับร่าง',
  unsaved: 'บันทึกหรือยกเลิกการแก้ไขรายละเอียดก่อนเลือกรูปหลัก',
  imageSaved: 'บันทึกรูปหลักแล้ว',
  imageUnconfirmed: 'ยืนยันรูปหลักไม่ได้ กรุณาโหลดข้อมูลล่าสุดก่อนเลือกอีกครั้ง',
  readiness: 'ความพร้อมเผยแพร่',
  source: 'ตรวจจากข้อมูลสินค้าที่บันทึกแล้ว',
  checking: 'กำลังตรวจสอบความพร้อม…',
  checkFailed: 'ตรวจสอบความพร้อมไม่สำเร็จ',
  retryCheck: 'ลองตรวจสอบอีกครั้ง',
  ready: 'ผ่านเงื่อนไขความพร้อมเผยแพร่',
  blocked: 'ยังไม่ผ่านเงื่อนไขความพร้อมเผยแพร่',
  recheck: 'ตรวจสอบอีกครั้ง',
  publish: 'เผยแพร่สินค้า',
  revert: 'นำกลับเป็นฉบับร่าง',
  confirmPublish: 'ยืนยันเผยแพร่สินค้านี้บนหน้าร้านหรือไม่',
  confirmRevert: 'ยืนยันนำสินค้านี้ออกจากหน้าร้านและกลับเป็นฉบับร่างหรือไม่',
  published: 'เผยแพร่สินค้าแล้ว',
  reverted: 'นำสินค้ากลับเป็นฉบับร่างแล้ว',
  checkStatus: 'กรุณาโหลดข้อมูลล่าสุดเพื่อตรวจสอบสถานะก่อนดำเนินการอีกครั้ง',
  publishFailed: 'เปลี่ยนสถานะเผยแพร่ไม่สำเร็จ กรุณาตรวจสอบเงื่อนไขล่าสุด',
  title: 'จัดการสินค้า',
  name: 'ชื่อสินค้า',
  details: 'รายละเอียด',
})
const { $api } = useNuxtApp()
const productId = computed(() => String(route.params.productId ?? ''))
const endpoint = computed(() => `v1/catalog/admin/products/${encodeURIComponent(productId.value)}`)
const { data, status, error, refresh } = await useAsyncData<AdminProduct & ArtworkFields>(computed(() => `admin-catalog-product:${productId.value}`), () => $api.getJson<AdminProduct & ArtworkFields>(endpoint.value, { cache: 'no-store' }).catch(asNuxtApiError))
const form = reactive({ name: '', slug: '', description: '' })
const productBusy = ref(false)
const artworkBusy = ref(false)
const priceBusy = ref(false)
const busy = computed(() => productBusy.value || artworkBusy.value || priceBusy.value)
const message = ref<keyof typeof copy.value | ''>('')
const failed = ref(false)
const conflict = ref(false)
const accessDenied = ref<401 | 403 | null>(null)
function priceSessionExpired() {
  accessDenied.value = 401
  data.value = undefined
  form.name = ''; form.slug = ''; form.description = ''
}
const nameInput = ref<HTMLInputElement | null>(null)
const catalogContext = computed(() => {
  if (data.value?.product_type === 'membership') return { path: '/admin/memberships', label: 'จัดการสมาชิกดิจิทัล', backLabel: 'กลับรายการสมาชิกดิจิทัล' }
  if (data.value?.product_type === 'game') return { path: '/admin/games', label: 'จัดการเกม', backLabel: 'กลับรายการเกม' }
  if (data.value?.product_type === 'social_service') return { path: '/admin/social', label: 'แค็ตตาล็อก Social', backLabel: 'กลับแค็ตตาล็อก Social' }
  if (data.value?.product_type === 'gear') return { path: '/admin/gear', label: 'อุปกรณ์เกมมิ่ง', backLabel: 'กลับรายการอุปกรณ์เกมมิ่ง' }
  return { path: '/admin/catalog', label: 'Catalog', backLabel: 'กลับรายการ' }
})
type PublicationReadiness = { product_id: string; eligible: boolean; blockers: string[] }
type ReadinessState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; result: PublicationReadiness }
const readiness = ref<ReadinessState>()
const readinessRefresh = ref(0)
const mounted = ref(false)
onMounted(() => { mounted.value = true })
watch([mounted, productId, status, error, accessDenied, () => data.value?.id, () => data.value?.row_version, readinessRefresh],
  ([isMounted, id, loadStatus, loadError, denied, loadedId], _, onCleanup) => {
    readiness.value = undefined
    if (!isMounted || loadStatus !== 'success' || loadError || denied || loadedId !== id) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    readiness.value = { kind: 'loading' }
    const current = () => !controller.signal.aborted && productId.value === id && data.value?.id === id && !accessDenied.value
    void (async () => {
      try {
        const result = await $api.getJson<PublicationReadiness>(`${endpoint.value}/publication-readiness`, { cache: 'no-store', signal: controller.signal })
        if (!current()) return
        if (!result || result.product_id !== id || typeof result.eligible !== 'boolean' ||
            !Array.isArray(result.blockers) || !result.blockers.every(item => typeof item === 'string') ||
            result.eligible !== (result.blockers.length === 0)) {
          readiness.value = { kind: 'error' }
          return
        }
        readiness.value = { kind: 'ready', result }
      } catch (cause) {
        if (!current()) return
        if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
          accessDenied.value = cause.status
          data.value = undefined
          form.name = ''; form.slug = ''; form.description = ''
          message.value = ''; conflict.value = true
        } else {
          readiness.value = { kind: 'error' }
        }
      }
    })()
  }, { immediate: true, flush: 'sync' })

type Category = { id: string; name: string; code: string; active: boolean }
type CategoryPage = { data: Category[]; total: number; page: number; pageSize: number }
type CategoryState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; result: CategoryPage }
const categoryPage = ref(1)
const categoryRefresh = ref(0)
const categoryState = ref<CategoryState>()
const categorySelected = ref('')
const categoryBusy = ref(false)
const categoryNotice = ref<{ text: string; error: boolean }>()
let categoryOperation = 0
const categoryIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const linkedCategoryIds = computed(() => data.value?.fromCatalogProductCategoriesProductId?.map(link => link.category_id) ?? [])
const categoryOptions = computed(() => categoryState.value?.kind === 'ready'
  ? categoryState.value.result.data.filter(category => !linkedCategoryIds.value.includes(category.id)) : [])
function categoryName(id: string) {
  return categoryState.value?.kind === 'ready' ? categoryState.value.result.data.find(category => category.id === id)?.name ?? id : id
}
const categoryEditable = computed(() => mounted.value && status.value === 'success' && !error.value &&
  !accessDenied.value && data.value?.id === productId.value && data.value?.status === 'draft')
watch([categoryEditable, productId, categoryPage, categoryRefresh], ([editable, id, page], _, onCleanup) => {
  categoryState.value = undefined
  categorySelected.value = ''
  if (!editable) return
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  categoryState.value = { kind: 'loading' }
  void (async () => {
    try {
      const result = await $api.getJson<CategoryPage>(`v1/master-data/categories?page=${page}&pageSize=25`, { cache: 'no-store', signal: controller.signal })
      if (controller.signal.aborted || productId.value !== id) return
      if (!result || result.page !== page || result.pageSize !== 25 || !Number.isSafeInteger(result.total) || result.total < 0 ||
          !Array.isArray(result.data) || !result.data.every(row => row && categoryIdPattern.test(row.id) &&
            typeof row.name === 'string' && typeof row.code === 'string' && row.active === true)) {
        categoryState.value = { kind: 'error' }
        return
      }
      categoryState.value = { kind: 'ready', result }
    } catch {
      if (!controller.signal.aborted && productId.value === id) categoryState.value = { kind: 'error' }
    }
  })()
}, { immediate: true, flush: 'sync' })
watch(productId, () => {
  categoryOperation++
  categoryBusy.value = false
  categoryNotice.value = undefined
  categoryPage.value = 1
}, { flush: 'sync' })
onBeforeUnmount(() => { categoryOperation++ })
function changeCategoryPage(next: number) {
  const result = categoryState.value?.kind === 'ready' ? categoryState.value.result : undefined
  if (categoryBusy.value || !result || next < 1 || next > Math.max(1, Math.ceil(result.total / result.pageSize))) return
  categoryPage.value = next
}
async function reloadCategories() {
  const id = productId.value
  await reload()
  if (productId.value !== id) return
  if (!error.value && data.value?.id === id && status.value === 'success') {
    categoryNotice.value = undefined
    categoryRefresh.value++
  }
}
async function linkCategory() {
  const product = data.value, categoryId = categorySelected.value
  if (!categoryEditable.value || !product || busy.value || categoryBusy.value || conflict.value || hasChanges.value ||
      !Number.isSafeInteger(product.row_version) || product.row_version < 1 || product.row_version > 2147483646 ||
      !categoryIdPattern.test(categoryId) || !categoryOptions.value.some(category => category.id === categoryId)) return
  const id = product.id, version = product.row_version, operation = ++categoryOperation
  const current = () => operation === categoryOperation && productId.value === id
  categoryBusy.value = true
  categoryNotice.value = undefined
  try {
    const result = await $api.postJson<{ category_id: string; row_version: number }, { product_id: string; category_id: string; row_version: number }>(
      `${endpoint.value}/draft/categories`, { category_id: categoryId, row_version: version })
    if (!current()) return
    if (!result || result.product_id !== id || result.category_id !== categoryId || result.row_version !== version + 1) {
      throw new Error('Unconfirmed category link')
    }
    await refresh()
    if (!current()) return
    if (error.value || status.value !== 'success' || data.value?.id !== id ||
        data.value.row_version < result.row_version || !linkedCategoryIds.value.includes(categoryId)) {
      conflict.value = true
      categoryNotice.value = { text: 'บันทึกหมวดหมู่แล้ว แต่ยังโหลดข้อมูลล่าสุดไม่ได้ กรุณาโหลดใหม่', error: true }
      return
    }
    categorySelected.value = ''
    categoryNotice.value = { text: 'เชื่อมหมวดหมู่กับสินค้าแล้ว', error: false }
  } catch (cause) {
    if (!current()) return
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      accessDenied.value = cause.status
      data.value = undefined
      form.name = ''; form.slug = ''; form.description = ''
      message.value = ''; conflict.value = true
      return
    }
    conflict.value = true
    const code = cause instanceof ApiRequestError ? cause.status : 0
    categoryNotice.value = { error: true, text: code === 409
      ? 'ข้อมูลสินค้าเปลี่ยนแล้ว กรุณาโหลดข้อมูลล่าสุดก่อนเชื่อมหมวดหมู่'
      : code === 404 ? 'ไม่พบสินค้าหรือหมวดหมู่ที่เปิดใช้งาน กรุณาโหลดข้อมูลล่าสุด'
      : 'ยังยืนยันผลการเชื่อมหมวดหมู่ไม่ได้ กรุณาโหลดข้อมูลล่าสุดก่อนดำเนินการอีกครั้ง' }
  } finally {
    if (current()) categoryBusy.value = false
  }
}


const hasChanges = computed(() => {
  const product = data.value
  return Boolean(product && (form.name.trim() !== product.name || form.slug.trim() !== product.slug || form.description !== (product.description ?? '')))
})
const publicationTarget = computed(() => {
  const product = data.value
  if (!mounted.value || status.value !== 'success' || error.value || accessDenied.value || conflict.value ||
      busy.value || categoryBusy.value || hasChanges.value || !product || product.id !== productId.value ||
      !Number.isInteger(product.row_version) || product.row_version < 1 || product.row_version >= 2147483647) return undefined
  if (product.status === 'published') return 'draft'
  if (product.status === 'draft' && readiness.value?.kind === 'ready' && readiness.value.result.eligible) return 'published'
  return undefined
})
function setForm(product: AdminProduct) {
  form.name = product.name
  form.slug = product.slug
  form.description = product.description ?? ''
}
watch(data, (product) => { if (product) setForm(product) }, { immediate: true })
watch(productId, () => { message.value = ''; failed.value = false; conflict.value = false; accessDenied.value = null })

async function reload() {
  await refresh()
  if (!error.value && data.value?.id === productId.value) {
    message.value = ''
    failed.value = false
    conflict.value = false
    accessDenied.value = null
  } else if (accessDenied.value) {
    const code = error.value?.statusCode ?? error.value?.status
    if (code === 401 || code === 403) accessDenied.value = code
    data.value = undefined
  }
}

async function discardChanges() {
  const product = data.value
  if (busy.value || categoryBusy.value || conflict.value || !hasChanges.value || !product || product.id !== productId.value || product.status !== 'draft') return
  setForm(product)
  failed.value = false
  message.value = 'discarded'
  await nextTick()
  nameInput.value?.focus()
}

async function save() {
  const product = data.value
  if (busy.value || categoryBusy.value || conflict.value || !hasChanges.value || !product || product.id !== productId.value || product.status !== 'draft') return
  const path = endpoint.value
  const requested = { name: form.name.trim(), slug: form.slug.trim(),
    description: form.description === (product.description ?? '') ? product.description : form.description }
  productBusy.value = true
  message.value = ''
  failed.value = false
  try {
    const saved = await $api.patchJson<unknown, Pick<AdminProduct, 'id' | 'name' | 'slug' | 'description' | 'status' | 'row_version'>>(`${path}/draft`, {
      ...requested,
      row_version: product.row_version,
      original: { name: product.name, slug: product.slug, description: product.description },
    })
    if (endpoint.value !== path) return
    if (!saved || saved.id !== product.id || saved.status !== 'draft' || saved.row_version !== product.row_version + 1 ||
        saved.name !== requested.name || saved.slug !== requested.slug || saved.description !== requested.description) {
      throw new Error('Unconfirmed draft response')
    }
    if (data.value?.id !== saved.id) return
    data.value = { ...data.value, ...saved }
    message.value = 'saved'
  } catch (cause) {
    if (endpoint.value !== path) return
    failed.value = true
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      accessDenied.value = cause.status
      data.value = undefined
      form.name = ''; form.slug = ''; form.description = ''
      message.value = ''; conflict.value = true
      return
    }
    const uncertain = !(cause instanceof ApiRequestError) || cause.status === 408 || cause.status >= 500
    conflict.value = uncertain || (cause instanceof ApiRequestError && cause.status === 409)
    message.value = uncertain ? 'saveUnconfirmed'
      : conflict.value ? 'changed' : 'saveFailed'
  } finally {
    productBusy.value = false
  }
}

const artworkOptions = computed(() => {
  const options = data.value?.artwork_options
  return Array.isArray(options) ? options.filter(option => option && categoryIdPattern.test(option.asset_id) &&
    productArtwork({ fromCatalogProductImagesProductId: [option] })) : []
})
const primaryId = computed(() => data.value?.fromCatalogProductImagesProductId?.find(image => image.is_primary)?.asset_id)
const artworkEditable = computed(() => categoryEditable.value && !busy.value && !categoryBusy.value &&
  !conflict.value && !hasChanges.value && Number.isInteger(data.value?.row_version) &&
  !!data.value && data.value.row_version > 0 && data.value.row_version < 2147483647)
let artworkOperation = 0
watch(productId, () => { artworkOperation++; artworkBusy.value = false }, { flush: 'sync' })
onBeforeUnmount(() => { artworkOperation++ })
async function selectArtwork(assetId: string) {
  const product = data.value
  if (!artworkEditable.value || !product || primaryId.value === assetId ||
      !artworkOptions.value.some(option => option.asset_id === assetId)) return
  const operation = ++artworkOperation
  const current = () => operation === artworkOperation && productId.value === product.id && !accessDenied.value
  const input = { asset_id: assetId, row_version: product.row_version }
  artworkBusy.value = true
  failed.value = false
  message.value = ''
  try {
    const receipt = await $api.patchJson<typeof input, typeof input & { product_id: string }>(
      `${endpoint.value}/primary-image`, input)
    if (!current()) return
    if (receipt?.product_id !== product.id || receipt.asset_id !== assetId ||
        receipt.row_version !== product.row_version + 1) throw new Error('Unconfirmed artwork selection')
    await refresh()
    if (!current()) return
    if (error.value || data.value?.id !== product.id || data.value.row_version !== receipt.row_version ||
        primaryId.value !== assetId) throw new Error('Artwork readback failed')
    message.value = 'imageSaved'
  } catch (cause) {
    if (!current()) return
    const code = cause instanceof ApiRequestError ? cause.status : error.value?.statusCode
    if (code === 401 || code === 403) {
      accessDenied.value = code
      data.value = undefined
      form.name = ''; form.slug = ''; form.description = ''
    } else {
      failed.value = true
      message.value = 'imageUnconfirmed'
    }
    conflict.value = true
  } finally {
    if (operation === artworkOperation) artworkBusy.value = false
  }
}

async function changePublication() {
  const product = data.value
  const target = publicationTarget.value
  if (!product || !target) return
  const question = target === 'published'
    ? copy.value.confirmPublish
    : copy.value.confirmRevert
  if (!window.confirm(question)) return
  const path = endpoint.value
  const current = () => endpoint.value === path && data.value?.id === product.id && !accessDenied.value
  productBusy.value = true
  failed.value = false
  message.value = ''
  try {
    const receipt = await $api.patchJson<{ status: typeof target; row_version: number },
      { product_id: string; status: string; row_version: number }>(`${path}/publication`, {
      status: target, row_version: product.row_version,
    })
    if (!current()) return
    if (receipt?.product_id !== product.id || receipt.status !== target || receipt.row_version !== product.row_version + 1 ||
        data.value?.row_version !== product.row_version) throw new Error('Unconfirmed publication response')
    data.value = { ...data.value, status: receipt.status, row_version: receipt.row_version }
    message.value = target === 'published' ? 'published' : 'reverted'
  } catch (cause) {
    if (!current()) return
    failed.value = true
    if (cause instanceof ApiRequestError && (cause.status === 401 || cause.status === 403)) {
      accessDenied.value = cause.status
      data.value = undefined
      form.name = ''; form.slug = ''; form.description = ''
      message.value = ''; conflict.value = true
      return
    }
    const uncertain = !(cause instanceof ApiRequestError) || cause.status === 408 || cause.status >= 500
    conflict.value = uncertain || cause.status === 409 || cause.status === 404
    if (conflict.value) {
      message.value = 'checkStatus'
    } else {
      message.value = 'publishFailed'
      readinessRefresh.value++
    }
  } finally {
    productBusy.value = false
  }
}
const errorMessage = computed(() => {
  const code = error.value?.statusCode ?? error.value?.status
  if (code === 401) return copy.value.signIn
  if (code === 403) return copy.value.denied
  if (code === 404) return copy.value.missing
  return copy.value.loadFailed
})
</script>
<template>
  <AdminWorkspace>
  <section class="catalog-admin-detail" data-v49-screen-id="79">
    <p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / <NuxtLink :to="catalogContext.path">{{ catalogContext.label }}</NuxtLink> / รายละเอียดสินค้า</p>
    <div class="detail-heading"><div :lang="locale"><span class="eyebrow">ADMIN · V49</span><h1>{{ copy.title }}</h1><p>{{ copy.intro }}</p></div><NuxtLink class="button-secondary" :to="catalogContext.path">{{ catalogContext.backLabel }}</NuxtLink></div>
    <div v-if="status==='pending'" :lang="locale" class="state-panel" aria-live="polite">{{ copy.loading }}</div>
    <div v-else-if="accessDenied" :lang="locale" class="state-panel error-panel" role="alert"><strong>{{ accessDenied === 401 ? copy.signIn : copy.denied }}</strong><button class="button-secondary" type="button" @click="reload">{{ copy.reload }}</button></div>
    <div v-else-if="error" :lang="locale" class="state-panel error-panel" role="alert"><strong>{{ errorMessage }}</strong><button class="button-secondary" type="button" @click="reload">{{ copy.retry }}</button></div>
    <template v-else-if="data">
      <div class="detail-card"><dl class="metadata"><dt>Canonical ID</dt><dd>{{ data.canonical_id }}</dd><dt>ประเภท</dt><dd>{{ data.product_type }}</dd><dt>สถานะ</dt><dd>{{ data.status }}</dd><dt>Row version</dt><dd>{{ data.row_version }}</dd></dl></div>
      <form :lang="locale" class="detail-card" @submit.prevent="save">
        <label class="form-field">{{ copy.name }}
          <input ref="nameInput" v-model.trim="form.name" pattern=".*\S.*" maxlength="240" required :disabled="busy || categoryBusy || data.status !== 'draft'">
        </label>
        <label class="form-field">Slug
          <input v-model.trim="form.slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxlength="160" required :disabled="busy || categoryBusy || data.status !== 'draft'">
        </label>
        <label class="form-field">{{ copy.details }}
          <textarea v-model="form.description" maxlength="10000" rows="5" :disabled="busy || categoryBusy || data.status !== 'draft'" />
        </label>
        <p v-if="data.status !== 'draft'" class="admin-note">{{ copy.draftOnly }}</p>
        <div class="form-actions">
          <button class="form-submit" type="submit" :disabled="busy || categoryBusy || conflict || !hasChanges || data.status !== 'draft'">{{ busy ? copy.saving : copy.save }}</button>
          <button v-if="data.status === 'draft'" class="button-secondary" type="button" :disabled="busy || categoryBusy || conflict || !hasChanges" @click="discardChanges">{{ copy.discard }}</button>
        </div>
        <p v-if="message" :class="failed ? 'form-error' : 'form-success'" :role="failed ? 'alert' : 'status'">{{ copy[message] }}</p>
        <button v-if="conflict" class="button-secondary" type="button" @click="reload">{{ copy.reload }}</button>
      </form>
      <section class="detail-card category-card" aria-labelledby="category-title">
        <h2 id="category-title">หมวดหมู่สินค้า</h2>
        <ul v-if="linkedCategoryIds.length">
          <li v-for="id in linkedCategoryIds" :key="id">{{ categoryName(id) }}</li>
        </ul>
        <p v-else class="admin-note">ยังไม่มีหมวดหมู่ที่เชื่อมกับสินค้า</p>
        <template v-if="data.status === 'draft'">
          <p v-if="hasChanges" class="admin-note">บันทึกหรือยกเลิกการแก้ไขรายละเอียดสินค้าก่อนเชื่อมหมวดหมู่</p>
          <p v-if="categoryState?.kind === 'loading'" role="status">กำลังโหลดหมวดหมู่…</p>
          <div v-else-if="categoryState?.kind === 'error'" role="alert">
            <p>โหลดหมวดหมู่ไม่สำเร็จ</p>
            <button type="button" class="button-secondary" :disabled="categoryBusy" @click="categoryRefresh++">ลองโหลดหมวดหมู่อีกครั้ง</button>
          </div>
          <template v-else-if="categoryState?.kind === 'ready'">
            <form class="category-form" @submit.prevent="linkCategory">
              <label class="form-field">เลือกหมวดหมู่ที่เปิดใช้งาน
                <select v-model="categorySelected" :disabled="busy || categoryBusy || conflict || hasChanges || !categoryOptions.length" required>
                  <option value="">เลือกหมวดหมู่</option>
                  <option v-for="category in categoryOptions" :key="category.id" :value="category.id">{{ category.name }} · {{ category.code }}</option>
                </select>
              </label>
              <button type="submit" class="form-submit" :disabled="busy || categoryBusy || conflict || hasChanges || !categorySelected">{{ categoryBusy ? 'กำลังเชื่อม…' : 'เชื่อมหมวดหมู่' }}</button>
            </form>
            <nav v-if="categoryState.result.total > categoryState.result.pageSize" class="category-pages" aria-label="หน้าหมวดหมู่">
              <button type="button" class="button-secondary" :disabled="categoryBusy || categoryPage <= 1" @click="changeCategoryPage(categoryPage - 1)">ก่อนหน้า</button>
              <span>หน้า {{ categoryPage }} / {{ Math.max(1, Math.ceil(categoryState.result.total / categoryState.result.pageSize)) }}</span>
              <button type="button" class="button-secondary" :disabled="categoryBusy || categoryPage * categoryState.result.pageSize >= categoryState.result.total" @click="changeCategoryPage(categoryPage + 1)">ถัดไป</button>
            </nav>
            <p v-if="!categoryOptions.length" class="admin-note">ไม่มีหมวดหมู่ที่เลือกเพิ่มได้ในหน้านี้</p>
          </template>
          <p v-if="categoryNotice" :class="categoryNotice.error ? 'form-error' : 'form-success'" :role="categoryNotice.error ? 'alert' : 'status'">{{ categoryNotice.text }}</p>
          <button v-if="conflict" type="button" class="button-secondary" :disabled="categoryBusy" @click="reloadCategories">โหลดข้อมูลล่าสุด</button>
        </template>
      </section>
      <section :lang="locale" class="detail-card" aria-labelledby="primary-artwork-title">
        <h2 id="primary-artwork-title">{{ copy.artwork }}</h2>
        <p v-if="primaryId && !artworkOptions.some(option => option.asset_id === primaryId)" class="admin-note">{{ copy.unavailable }}</p>
        <p v-else-if="!primaryId" class="admin-note">{{ copy.unset }}</p>
        <p v-if="!artworkOptions.length" class="admin-note">{{ copy.noImages }}</p>
        <div v-else class="artwork-options">
          <button
            v-for="(option, index) in artworkOptions" :key="option.asset_id" type="button"
            class="button-secondary" :aria-pressed="primaryId === option.asset_id"
            :disabled="!artworkEditable || primaryId === option.asset_id" @click="selectArtwork(option.asset_id)">
            <img :src="option.artwork_url" :alt="option.alt_text || copy.image + (index + 1)" width="152" height="88">
            {{ primaryId === option.asset_id ? copy.current : copy.selectImage }}
          </button>
        </div>
        <p v-if="data.status !== 'draft'" class="admin-note">{{ copy.draftImage }}</p>
        <p v-else-if="hasChanges" class="admin-note">{{ copy.unsaved }}</p>
      </section>
      <AdminInitialPrice
        v-if="data.status === 'draft' && data.fromCatalogProductVariantsProductId.length"
        :key="data.id + ':' + data.row_version" class="detail-card" :product-id="data.id"
        :version="data.row_version" :variants="data.fromCatalogProductVariantsProductId"
        :disabled="busy || categoryBusy || conflict || hasChanges || data.id !== productId"
        @saving="priceBusy = $event" @expired="priceSessionExpired" @updated="refresh()"
      />
      <AdminDistributionApproval :product-id="productId" :version="data.row_version" @updated="refresh()" />
      <section :lang="locale" class="detail-card readiness-card" aria-labelledby="publication-readiness-title">
        <h2 id="publication-readiness-title">{{ copy.readiness }}</h2>
        <p class="admin-note">{{ copy.source }}</p>
        <p v-if="!readiness || readiness.kind === 'loading'" role="status">{{ copy.checking }}</p>
        <div v-else-if="readiness.kind === 'error'" role="alert">
          <p>{{ copy.checkFailed }}</p>
          <button type="button" class="button-secondary" @click="readinessRefresh++">{{ copy.retryCheck }}</button>
        </div>
        <template v-else-if="readiness.kind === 'ready'">
          <p role="status">{{ readiness.result.eligible ? copy.ready : copy.blocked }}</p>
          <ul v-if="readiness.result.blockers.length">
            <li v-for="(blocker, index) in readiness.result.blockers" :key="index">{{ blockerLabel(blocker, locale) }}</li>
          </ul>
          <button type="button" class="button-secondary" @click="readinessRefresh++">{{ copy.recheck }}</button>
        </template>
        <button
          v-if="data.status === 'draft' || data.status === 'published'" type="button"
          class="button-secondary" :disabled="!publicationTarget" @click="changePublication">
          {{ data.status === 'published' ? copy.revert : copy.publish }}
        </button>
      </section>
      <section class="detail-card"><h2>แพ็กเกจและ variants</h2><div v-if="data.fromCatalogProductVariantsProductId.length" class="table-frame"><table><thead><tr><th>SKU</th><th>ชื่อ</th><th>จำนวน</th><th>Fulfillment</th><th>สถานะ</th></tr></thead><tbody><tr v-for="variant in data.fromCatalogProductVariantsProductId" :key="variant.id"><td>{{ variant.sku }}</td><td>{{ variant.name }}</td><td>{{ variant.quantity }}</td><td>{{ variant.fulfillment_mode }}</td><td>{{ variant.status }}</td></tr></tbody></table></div><p v-else class="admin-note">ไม่มี variants ในข้อมูลจริง</p></section>
    </template>
  </section>
  </AdminWorkspace>
</template>
<style scoped>
.artwork-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(156px,100%),1fr));gap:12px}
.artwork-options button{display:grid;justify-items:center;height:auto;white-space:normal;padding:10px;gap:8px}
.artwork-options img{max-width:100%;object-fit:contain}
.artwork-options [aria-pressed=true]{outline:2px solid currentColor;opacity:1}
.catalog-admin-detail{max-width:980px;margin:auto}.detail-heading{display:flex;align-items:center;justify-content:space-between;margin:20px 0}.detail-heading h1{margin:5px 0;font-size:27px}.detail-heading p{margin:0;color:var(--muted)}.detail-card{margin:14px 0;padding:17px;border:1px solid var(--border);border-radius:10px;background:var(--surface)}.metadata{display:grid;grid-template-columns:130px 1fr;gap:8px 14px;margin:0;font-size:13px}.metadata dt{color:var(--muted)}.metadata dd{margin:0;overflow-wrap:anywhere}.form-field{display:grid;gap:6px;margin:13px 0;font-size:13px}.form-field input,.form-field textarea{width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font:inherit}.form-field input:disabled,.form-field textarea:disabled{opacity:.65}.form-actions{display:flex;flex-wrap:wrap;gap:8px}.form-submit{min-height:40px;padding:0 15px;border:0;border-radius:8px;color:#fff;background:var(--primary);font-weight:700}.form-submit:disabled{opacity:.55}.form-error{color:#b42318}.form-success{color:#176b45}.admin-note{color:var(--muted);font-size:12px}.table-frame{overflow:auto}table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:10px;text-align:left;border-bottom:1px solid var(--border);white-space:nowrap}th{font-size:11px;color:var(--muted)}@media(max-width:620px){.detail-heading{align-items:flex-start}.metadata{grid-template-columns:100px 1fr}}
.readiness-card h2{margin:0 0 5px;font-size:18px}.readiness-card ul{padding-inline-start:22px}.readiness-card p{margin:8px 0}
.category-card h2{margin:0 0 8px;font-size:18px}.category-card ul{padding-inline-start:22px;overflow-wrap:anywhere}.category-form,.category-pages{display:flex;align-items:end;flex-wrap:wrap;gap:8px}.category-form .form-field{flex:1 1 200px;margin:8px 0}.category-form select{width:100%;min-height:40px;padding:8px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font:inherit}.category-form .form-submit{margin:8px 0}.category-pages{align-items:center;margin:10px 0}
</style>
