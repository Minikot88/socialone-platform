<script setup lang="ts">
type Market = { id: string; code: string }
type ActivityPage = { total: number }
const props = defineProps<{ code: string }>()
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const { data: markets } = await useAsyncData<Market[]>('store-activity-link-markets',
  () => $api.getJson<Market[]>('v1/catalog/markets'))
const market = computed(() => markets.value?.find(item => item.code.toUpperCase() === props.code.toUpperCase()))
const { data: activities } = await useAsyncData<{ marketId: string; total: number } | null>(
  () => 'store-activity-link-count:' + (market.value?.id ?? ''),
  async () => {
    const id = market.value?.id
    if (!id) return null
    const page = await $api.getJson<ActivityPage>('v1/content/activities/markets/' + encodeURIComponent(id) + '?page=1&pageSize=1')
    return { marketId: id, total: page.total }
  },
)
const count = computed(() => activities.value?.marketId === market.value?.id &&
  Number.isSafeInteger(activities.value?.total) && (activities.value?.total ?? -1) >= 0 ? activities.value?.total : undefined)
const destination = computed(() => localePath({ path: '/activities', query: market.value ? { market: market.value.id } : {} }))
</script>

<template>
  <div class="market-activity-link">
    <NuxtLink :to="destination" class="button-secondary">
      <StoreIcon name="calendar" />
      {{ market ? (locale === 'en' ? 'Activities in this market' : 'กิจกรรมในตลาดนี้') : (locale === 'en' ? 'View all activities' : 'ดูกิจกรรมทั้งหมด') }}
      <span v-if="count !== undefined">({{ count }})</span>
    </NuxtLink>
  </div>
</template>

<style scoped>
.market-activity-link { display:flex; justify-content:flex-end; margin:8px 0; }
.market-activity-link a { display:inline-flex; align-items:center; gap:6px; min-height:34px; padding:5px 10px; font-size:14px; font-weight:700; }
.market-activity-link .store-icon { width:17px; height:17px; }
@media(max-width:760px) { .market-activity-link { justify-content:flex-start; } }
</style>
