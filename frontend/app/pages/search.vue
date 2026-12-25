<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
type Row = Record<string, unknown> & { id?: string; slug?: string; name?: string; title?: string; description?: string | null }
type Result = { kind: string; title: string; rows: Row[]; hrefPrefix: string }
type SearchData = { groups: Result[]; failedCount: number }
const route = useRoute(); const { $api } = useNuxtApp()
const q = computed(() => typeof route.query.q === 'string' ? route.query.q.trim().slice(0, 100) : '')
const { data, status, error, refresh } = await useAsyncData('global-search', async () => {
  if (!q.value) return { groups: [], failedCount: 0 } as SearchData
  const encoded = encodeURIComponent(q.value)
  const [products, social, listings, gear, memberships] = await Promise.allSettled([
    $api.getJson<{data?: Row[]}>(`v1/catalog/products?q=${encoded}&page=1&pageSize=12`),
    $api.getJson<{data?: Row[]}>(`v1/social/services?q=${encoded}&page=1&pageSize=12`),
    $api.getJson<{data?: Row[]}>(`v1/marketplace/listings?q=${encoded}&page=1&pageSize=12`),
    $api.getJson<{data?: Row[]}>(`v1/marketplace/gear?q=${encoded}&page=1&pageSize=12`),
    $api.getJson<{data?: Row[]}>(`v1/digital/memberships?q=${encoded}&page=1&pageSize=12`),
  ])
  const groups: Result[] = [
    { kind: 'products', title: 'เติมเกมและสินค้า', rows: products.status === 'fulfilled' ? products.value.data ?? [] : [], hrefPrefix: '/product/' },
    { kind: 'social', title: 'บริการโซเชียล', rows: social.status === 'fulfilled' ? social.value.data ?? [] : [], hrefPrefix: '/social/' },
    { kind: 'listings', title: 'ตลาดบัญชีเกม', rows: listings.status === 'fulfilled' ? listings.value.data ?? [] : [], hrefPrefix: '/marketplace/accounts/' },
    { kind: 'gear', title: 'อุปกรณ์เกมมิ่ง', rows: gear.status === 'fulfilled' ? gear.value.data ?? [] : [], hrefPrefix: '/marketplace/gear/' },
    { kind: 'memberships', title: 'สมาชิกดิจิทัล', rows: memberships.status === 'fulfilled' ? memberships.value.data ?? [] : [], hrefPrefix: '/digital/memberships/' },
  ]
  const allResults = [products, social, listings, gear, memberships]
  const firstFailure = allResults.find((result) => result.status === 'rejected')
  if (firstFailure?.status === 'rejected' && allResults.every((result) => result.status === 'rejected')) throw firstFailure.reason
  return { groups, failedCount: allResults.filter((result) => result.status === 'rejected').length }
}, { watch: [q] })
const groupsWithResults = computed(() => (data.value?.groups ?? []).filter((group) => group.rows.length))
const resultHref = (group: Result, row: Row) => `${group.hrefPrefix}${encodeURIComponent(String(row.slug ?? row.id ?? ''))}`
const message = computed(() => error.value instanceof ApiRequestError && error.value.status === 401 ? 'โปรดเข้าสู่ระบบเพื่อค้นหาข้อมูลบัญชีของคุณ' : 'ค้นหาบางหมวดไม่สำเร็จ กรุณาลองอีกครั้ง')
</script>
<template><section class="page-wrap search-page"><p class="breadcrumb"><NuxtLink to="/">หน้าแรก</NuxtLink> / ค้นหา</p><span class="eyebrow">ค้นหาทุกตลาด</span><h1 class="page-title">ผลการค้นหา</h1><p v-if="q" class="page-intro">คำค้น: “{{ q }}”</p><div v-else class="state-panel empty-state">กรอกคำค้นในช่องค้นหาด้านบน</div><div v-if="status==='pending'" class="state-panel" aria-live="polite">กำลังค้นหา…</div><div v-else-if="error" class="state-panel error-panel" role="alert"><strong>{{ message }}</strong><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div><template v-else-if="q"><div v-if="data?.failedCount" class="state-panel error-panel" role="status"><strong>ค้นหาบางหมวดไม่สำเร็จ</strong><button class="button-secondary" @click="refresh()">ลองอีกครั้ง</button></div><div v-if="!groupsWithResults.length && !data?.failedCount" class="state-panel empty-state"><strong>ไม่พบผลลัพธ์</strong><p>ลองใช้คำค้นอื่น</p></div><section v-for="group in groupsWithResults" :key="group.kind" class="search-group"><div class="section-heading"><h2>{{ group.title }}</h2><span>{{ group.rows.length }} รายการ</span></div><div class="search-results"><NuxtLink v-for="row in group.rows" :key="String(row.id)" class="search-result" :to="resultHref(group, row)"><strong>{{ row.name ?? row.title ?? 'รายการ' }}</strong><span v-if="row.description">{{ row.description }}</span></NuxtLink></div></section></template></section></template>
<style scoped>.page-wrap{max-width:1100px;margin:auto}.search-group{margin-top:24px}.search-group .section-heading span{color:var(--muted);font-size:12px}.search-results{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.search-result{display:grid;gap:6px;padding:16px;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--text);text-decoration:none}.search-result span{font-size:12px;color:var(--muted)}@media(max-width:720px){.search-results{grid-template-columns:1fr}}</style>
