import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useAsyncData, useI18n, useNuxtApp } from '#imports'

type Availability = { available: boolean; stock_available: number | null }
type Result = Availability & { variantId: string }

// Availability is a stored SocialOne read. It never authorizes a purchase.
export function useCatalogAvailability(variant: MaybeRefOrGetter<string>) {
  const { $api } = useNuxtApp()
  const { locale } = useI18n()
  const id = computed(() => toValue(variant))
  const { data, status, error, refresh } = useAsyncData<Result>(
    () => 'catalog-availability:' + id.value,
    async () => {
      const variantId = id.value
      if (!variantId) return { variantId, available: false, stock_available: null }
      const result = await $api.getJson<Availability>('v1/catalog/variants/' + encodeURIComponent(variantId) + '/availability')
      return { variantId, available: result.available === true, stock_available: result.stock_available }
    },
  )
  const available = computed(() => !!id.value && status.value === 'success' && data.value?.variantId === id.value && data.value.available)
  const failed = computed(() => !!id.value && status.value === 'error' && !!error.value)
  const canRetry = computed(() => !!id.value && (failed.value || (status.value === 'success' && data.value?.variantId === id.value && !available.value)))
  const message = computed(() => {
    if (!id.value) return ''
    const en = locale.value === 'en'
    if (failed.value) return en ? 'Could not verify availability' : 'ตรวจสอบความพร้อมไม่สำเร็จ'
    if (status.value !== 'success' || data.value?.variantId !== id.value) return en ? 'Checking availability…' : 'กำลังตรวจสอบความพร้อม…'
    return available.value
      ? (en ? 'Available according to the catalog' : 'แค็ตตาล็อกยืนยันว่าพร้อมให้บริการ')
      : (en ? 'Availability has not been confirmed' : 'ยังไม่ยืนยันความพร้อมให้บริการ')
  })
  return { available, failed, canRetry, message, retry: refresh }
}
