<script setup lang="ts">
import { ApiRequestError } from '@socialone/api-client'

type Market = { id: string; code: string; name?: string; description?: string }
type Result = Market[] | { data?: Market[] }
const { $api } = useNuxtApp()
const { locale } = useI18n()
const localePath = useLocalePath()
const { data, status, error, refresh } = await useAsyncData<Result>('about-markets', () => $api.getJson('v1/catalog/markets'))
const markets = computed(() => Array.isArray(data.value) ? data.value : data.value?.data ?? [])
const marketHeading = ref<HTMLElement | null>(null)
const retryButton = ref<HTMLButtonElement | null>(null)
const ready = ref(false)
onMounted(() => { ready.value = true })
const english = computed(() => locale.value === 'en')
const copy = computed(() => english.value ? {
  home: 'Home', title: 'About SocialOne', introduction: 'About us', overview: 'SocialOne connects digital services and marketplaces.',
  markets: 'Open marketplaces', checking: 'Checking marketplaces…', failed: 'Could not load marketplaces.',
  connection: 'Could not connect to marketplace information.', retry: 'Try again', empty: 'No marketplaces are open yet.',
  availability: 'Marketplaces appear when they are open and have published listings.',
  principles: 'How we provide services', note: 'Marketplace availability may change. Draft marketplaces and listings remain private.',
  contact: 'Contact us',
} : {
  home: 'หน้าแรก', title: 'เกี่ยวกับ SocialOne', introduction: 'เกี่ยวกับเรา', overview: 'SocialOne รวมบริการดิจิทัลและตลาดไว้ในที่เดียว',
  markets: 'ตลาดที่เปิดให้บริการ', checking: 'กำลังตรวจสอบตลาด…', failed: 'ตรวจสอบข้อมูลตลาดไม่สำเร็จ',
  connection: 'เชื่อมต่อข้อมูลตลาดไม่ได้', retry: 'ลองอีกครั้ง', empty: 'ยังไม่มีตลาดที่เปิดให้บริการ',
  availability: 'ตลาดจะแสดงเมื่อระบบเปิดใช้งานและมีรายการที่เผยแพร่',
  principles: 'แนวทางการให้บริการ', note: 'ความพร้อมของตลาดและสินค้าอาจเปลี่ยนตามการตรวจสอบของระบบ ข้อมูลที่ยังเป็นร่างไม่แสดงบนหน้าร้าน',
  contact: 'ติดต่อเรา',
})
useSeoMeta({ title: () => copy.value.title })

async function retryMarkets() {
  if (!ready.value) return
  await refresh()
  await nextTick()
  if (document.activeElement !== document.body) return
  if (error.value) retryButton.value?.focus()
  else marketHeading.value?.focus()
}
import CustomerSurface from '../components/CustomerSurface.vue'
</script>

<template>
  <CustomerSurface group="ข่าวสารและช่วยเหลือ" title="เกี่ยวกับ SocialOne" subtitle="About SocialOne" icon="document">
    <template #heading><h1 class="page-title">{{ copy.title }}</h1></template>
  <section class="about-page" :lang="locale" data-v49-screen="66">

    <article class="about-article">
      <header class="about-document-heading">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s9-5 9-11V5l-9-3-9 3v6c0 6 9 11 9 11z M8 12l3 3 5-6"/></svg>
        <div><small>About Us</small><h2>{{ copy.title }}</h2></div>
      </header>
      <section>
        <h2>{{ copy.introduction }}</h2>
        <p>{{ copy.overview }}</p>
      </section>
      <section>
        <h2 ref="marketHeading" tabindex="-1">{{ copy.markets }}</h2>
        <p v-if="status === 'pending'" role="status">{{ copy.checking }}</p>
        <div v-else-if="error" class="state-panel error-panel" role="alert">
          {{ error instanceof ApiRequestError ? copy.failed : copy.connection }}
          <button ref="retryButton" type="button" class="button-secondary" :disabled="!ready" @click="retryMarkets">{{ copy.retry }}</button>
        </div>
        <div v-else-if="!markets.length" class="state-panel empty-state">
          <strong>{{ copy.empty }}</strong><p>{{ copy.availability }}</p>
        </div>
        <ul v-else class="market-list">
          <li v-for="market in markets" :key="market.id">
            <strong>{{ market.name ?? market.code }}</strong>
            <span v-if="market.description">{{ market.description }}</span>
          </li>
        </ul>
      </section>
      <section>
        <h2>{{ copy.principles }}</h2>
        <p>{{ copy.note }}</p>
      </section>
      <footer class="about-actions">
        <NuxtLink class="button-secondary" :to="localePath('/contact')">{{ copy.contact }}</NuxtLink>
      </footer>
    </article>
  </section>

  </CustomerSurface>
</template>

<style scoped>
.about-page { max-width: 1160px; margin: auto; }
.about-heading, .about-article { border: 1px solid var(--border); border-radius: 10px; }
.about-heading { padding: 14px 16px; background: var(--surface-soft); }
.about-heading .page-title { margin: 0; }
.about-heading p { margin: 3px 0 0; color: var(--muted); }
.about-article { max-width: 850px; margin: 10px auto 0; background: var(--surface); }
.about-article section { padding: 16px; }
.about-article section + section, .about-actions { border-top: 1px solid var(--border); }
.about-article h2 { margin: 0 0 6px; font-size: 17px; }
.about-article p { margin: 0; color: var(--muted); line-height: 1.7; }
.market-list { display: grid; gap: 9px; margin: 0; padding-inline-start: 20px; }
.market-list span { display: block; color: var(--muted); }
.market-list li { overflow-wrap: anywhere; }
.about-actions { display: flex; justify-content: flex-end; padding: 12px 16px; }
</style>

<style scoped>
.about-article { margin: 0 auto; overflow: hidden; }
.about-document-heading { display: flex; align-items: center; gap: 12px; padding: 18px; background: var(--surface-soft); border-bottom: 1px solid var(--border); }
.about-document-heading svg { width: 44px; height: 44px; padding: 9px; color: var(--primary-text); border: 1px solid var(--border); border-radius: 10px; }
.about-document-heading small { color: var(--muted); font-size: 13px; }
.about-document-heading h2 { margin: 2px 0 0; font-size: 19px; font-weight: 700; }
.about-article section { padding: 20px; }
@media (max-width: 700px) { .about-article section, .about-document-heading { padding: 14px; } }
</style>
