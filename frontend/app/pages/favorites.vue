<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'
import CustomerSurface from '../components/CustomerSurface.vue'

type Favorite = { product_id: string; relatedProductId: { id: string; slug: string; name: string } }
const { $api } = useNuxtApp()
const localePath = useLocalePath()
const { data, status, error, refresh } = await useAsyncData(
  'my-favorites',
  async () => {
    try { return await $api.getJson<Favorite[]>('v1/commerce/favorites') }
    catch (cause) { return asNuxtApiError(cause) }
  },
  { server: false },
)
const pending = ref('')
const busy = ref(false)
const failure = ref('')
const sessionExpired = ref(false)
const sessionNotice = ref<HTMLElement>()
const signIn = { path: '/auth/login', query: { returnTo: '/favorites' } }
const heading = ref<HTMLHeadingElement>()
const readError = ref<HTMLDivElement>()
const retryButton = ref<HTMLButtonElement>()

async function retryFavorites() {
  await refresh()
  await nextTick()
  if (!heading.value?.isConnected) return
  const active = document.activeElement
  if (active !== document.body && active !== retryButton.value) return
  const target = error.value
    ? sessionNotice.value?.querySelector('a') ?? retryButton.value ?? readError.value?.querySelector('a') ?? readError.value
    : heading.value
  target?.focus()
}

async function remove(item: Favorite) {
  if (busy.value || sessionExpired.value || pending.value !== item.product_id) return
  busy.value = true
  failure.value = ''
  try {
    await $api.deleteJson(`v1/commerce/favorites/${encodeURIComponent(item.product_id)}`)
    data.value = data.value?.filter(row => row.product_id !== item.product_id)
    pending.value = ''
  } catch (cause) {
    if (cause instanceof ApiRequestError && cause.status === 401) {
      sessionExpired.value = true
      await nextTick()
      sessionNotice.value?.querySelector('a')?.focus()
    } else {
      failure.value = 'นำสินค้าออกไม่สำเร็จ กรุณาลองอีกครั้ง'
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <CustomerSurface wide group="บัญชีลูกค้า" title="รายการโปรด" subtitle="Favorites" icon="user">
    <template #heading><h1 ref="heading" class="page-title" tabindex="-1">รายการโปรด</h1></template>
    <section class="saved-page">
      <p v-if="status === 'pending' || status === 'idle'" class="state-panel" role="status">กำลังโหลดรายการ…</p>
      <div v-else-if="error && error.statusCode !== 401" ref="readError" class="state-panel error-panel" role="alert" tabindex="-1">
        <template v-if="error.statusCode === 403">
          ไม่มีสิทธิ์ดูรายการโปรดของบัญชีนี้
        </template>
        <template v-else>
          โหลดรายการไม่สำเร็จ <button ref="retryButton" type="button" class="button-secondary" @click="retryFavorites">ลองอีกครั้ง</button>
        </template>
      </div>
      <template v-else>
        <div v-if="error?.statusCode === 401 || sessionExpired" ref="sessionNotice" class="saved-empty" role="alert">
          <span class="saved-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 8.5c0 4.5-8.8 11-8.8 11s-8.8-6.5-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg></span>
          <h2>เข้าสู่ระบบเพื่อดูรายการโปรด</h2>
          <p>บันทึกเกมหรือสินค้าที่คุณสนใจเพื่อกลับมาดูภายหลัง</p>
          <NuxtLink :to="signIn" class="saved-primary">เข้าสู่ระบบ</NuxtLink>
        </div>
        <div v-else-if="!data?.length" class="saved-empty">
          <span class="saved-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 8.5c0 4.5-8.8 11-8.8 11s-8.8-6.5-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg>
          </span>
          <h2>ยังไม่มีรายการโปรด</h2>
          <p>บันทึกเกมหรือสินค้าที่คุณสนใจเพื่อกลับมาดูภายหลัง</p>
          <NuxtLink :to="localePath('/catalog/game-topup')" class="saved-primary">เลือกดูเกม</NuxtLink>
        </div>
        <section class="saved-panel" aria-labelledby="saved-list-heading">
          <h2 id="saved-list-heading">สินค้าและบริการที่สนใจ</h2>
          <p v-if="error?.statusCode === 401 || sessionExpired" class="saved-muted">เข้าสู่ระบบเพื่อดูสินค้าและบริการที่บันทึกไว้</p>
          <p v-else-if="!data?.length" class="saved-muted">ยังไม่มีรายการ</p>
          <ul v-else class="saved-list">
            <li v-for="item in data" :key="item.product_id">
              <div>
                <h3><NuxtLink :to="localePath('/product/' + encodeURIComponent(item.product_id))">{{ item.relatedProductId.name }}</NuxtLink></h3>
                <template v-if="pending === item.product_id">
                  <p>นำสินค้านี้ออกจากรายการโปรดหรือไม่</p>
                  <p v-if="failure" class="state-panel error-panel" role="alert">{{ failure }}</p>
                  <div class="favorite-actions">
                    <button type="button" class="button-secondary" :disabled="busy || sessionExpired" @click="remove(item)">ยืนยันนำออก</button>
                    <button type="button" class="button-secondary" :disabled="busy" @click="pending = ''; failure = ''">ยกเลิก</button>
                  </div>
                </template>
              </div>
              <button v-if="pending !== item.product_id" type="button" class="button-secondary" :disabled="busy || sessionExpired"
                :aria-label="'นำออก ' + item.relatedProductId.name" @click="pending = item.product_id; failure = ''">นำออก</button>
            </li>
          </ul>
        </section>
      </template>
    </section>
  </CustomerSurface>
</template>

<style scoped>
.saved-page { display: grid; gap: 14px; }
.saved-empty, .saved-panel { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }
.saved-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; min-height: 360px; padding: 28px 16px; text-align: center; }
.saved-icon { width: 88px; height: 88px; display: grid; place-items: center; border: 1px solid var(--border); border-radius: 26px; color: var(--primary-text); background: linear-gradient(135deg, var(--surface-soft), var(--surface)); box-shadow: 0 5px 14px rgb(23 65 100 / 7%); }
.saved-icon svg { width: 38px; height: 38px; }
.saved-empty h2 { margin: 4px 0 0; font-size: 22px; }
.saved-empty p, .saved-muted { margin: 0; color: var(--muted); font-size: 14px; }
.saved-primary { display: inline-flex; align-items: center; justify-content: center; min-height: 38px; padding: 0 13px; margin-top: 8px; background: var(--primary); color: white; border-radius: 7px; font-weight: 700; font-size: 14px; text-decoration: none; }
.saved-panel { padding: 16px; }
.saved-panel h2 { margin: 0 0 8px; font-size: 17px; }
.saved-list { margin: 0; padding: 0; list-style: none; }
.saved-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 1px solid var(--border); overflow-wrap: anywhere; }
.saved-list h3 { margin: 0; font-size: 15px; }
.favorite-actions { display: flex; flex-wrap: wrap; gap: 8px; }
@media (max-width: 700px) {
  .saved-empty { min-height: 338px; }
  .saved-icon { width: 76px; height: 76px; border-radius: 24px; }
  .saved-icon svg { width: 32px; height: 32px; }
  .saved-empty h2 { font-size: 20px; }
  .saved-panel { padding: 12px; }
}
</style>
