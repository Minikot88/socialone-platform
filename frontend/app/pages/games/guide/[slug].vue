<script setup lang="ts">
const route = useRoute()
const { $api } = useNuxtApp()
const slug = computed(() => String(route.params.slug))
const isProductId = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

type Game = { id: string; name: string; slug: string; product_type: string }
type Guide = { id: string; body?: { title?: string; content?: string; summary?: string } }

const ready = ref(false)
onMounted(() => { ready.value = true })
const { data, status, error, refresh } = await useAsyncData(
  () => 'uid-guide:' + slug.value,
  async () => {
    if (!isProductId(slug.value)) return { game: null, guides: [] }
    try {
      const game = await $api.getJson<Game>('v1/catalog/products/' + encodeURIComponent(slug.value))
      if (game.product_type !== 'game') return { game: null, guides: [] }
      const params = new URLSearchParams({ type: 'guide', category: 'uid', pageSize: '10' })
      const guides = await $api.getJson<{ data: Guide[] }>(`v1/content/activities/games/${encodeURIComponent(game.id)}?${params}`)
      return { game, guides: guides.data.filter(item => item.body?.content || item.body?.summary) }
    } catch (cause) { return asNuxtApiError(cause) }
  },
)

// General instructions apply to games that use a player identifier.
const steps = [
  { title: 'เปิดเกมและเข้าสู่โปรไฟล์', text: 'เปิดเกมและไปที่หน้าโปรไฟล์ของบัญชีที่ต้องการเติม' },
  { title: 'คัดลอก UID', text: 'คัดลอกหมายเลข UID ที่แสดงในโปรไฟล์ บางเกมอาจเรียก Player ID หรือ User ID' },
  { title: 'ตรวจสอบ UID ก่อนยืนยัน', text: 'กลับมาที่ SocialOne วาง UID และตรวจสอบให้ตรงกับบัญชีเกมก่อนยืนยันชำระเงิน' },
]
</script>

<template>
  <section class="page-wrap guide-page" data-v49-screen="8">
    <p class="breadcrumb"><NuxtLink to="/">SocialOne</NuxtLink> / <NuxtLink to="/catalog/game-topup">เติมเกม</NuxtLink> / คู่มือค้นหา UID</p>
    <header class="guide-heading">
      <span class="guide-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10c2 0 3 2 4 5l1 4c.5 2-2 3-3 1l-3-3H8l-3 3c-1 2-3.5 1-3-1l1-4c1-3 2-5 4-5z M7 9v4 M5 11h4 M16 10h.01 M19 12h.01"/></svg></span>
      <div><h1>คู่มือค้นหา UID</h1><p>UID Guide</p></div>
    </header>
    <section class="guide-content" aria-labelledby="guide-title">
      <header class="guide-banner">
        <span class="guide-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10c2 0 3 2 4 5l1 4c.5 2-2 3-3 1l-3-3H8l-3 3c-1 2-3.5 1-3-1l1-4c1-3 2-5 4-5z M7 9v4 M5 11h4 M16 10h.01 M19 12h.01"/></svg></span>
        <div><p>คู่มือใช้งาน</p><h2 id="guide-title">คู่มือค้นหา UID</h2></div>
      </header>
      <div class="guide-steps">
        <article v-for="step in steps" :key="step.title" class="guide-step">
          <h3>{{ step.title }}</h3><p>{{ step.text }}</p>
        </article>
      </div>
      <p v-if="status === 'pending'" class="guide-notice" role="status">กำลังโหลดข้อมูลเกม…</p>
      <div v-else-if="error" class="guide-notice" :role="error.statusCode === 404 ? 'status' : 'alert'">
        <template v-if="error.statusCode === 404">ไม่พบเกมหรือคู่มือที่เผยแพร่</template>
        <template v-else>โหลดคู่มือไม่สำเร็จ <button type="button" class="button-secondary" :disabled="!ready" @click="refresh()">ลองอีกครั้ง</button></template>
      </div>
      <p v-else-if="!data?.game" class="guide-notice" role="status">ไม่พบเกมที่เผยแพร่</p>
      <template v-else-if="data.guides.length">
        <div class="guide-published">
          <h3>{{ data.game.name }}</h3>
          <article v-for="guide in data.guides" :key="guide.id" class="guide-step">
            <h3 v-if="guide.body?.title">{{ guide.body.title }}</h3>
            <p>{{ guide.body?.content ?? guide.body?.summary }}</p>
          </article>
        </div>
      </template>
      <footer class="guide-footer"><NuxtLink v-if="data?.game" class="guide-return" :to="'/games/' + encodeURIComponent(data.game.id)">กลับไปหน้ารายละเอียดเกม</NuxtLink><NuxtLink v-else class="guide-return" to="/catalog/game-topup">กลับไปเติมเกม</NuxtLink></footer>
    </section>
  </section>
</template>

<style scoped>
.guide-page { min-width:0; }
.guide-heading { display:flex; align-items:center; gap:12px; max-width:1160px; min-height:84px; margin:12px auto 10px; padding:12px 14px; border:1px solid var(--border); border-radius:10px; background:linear-gradient(110deg,var(--surface),var(--surface-soft)); }
.guide-heading h1 { margin:0; font-size:26px; line-height:1.25; font-weight:750; }
.guide-heading p, .guide-banner p { margin:3px 0 0; color:var(--muted); font-size:14px; }
.guide-icon { display:grid; place-items:center; flex:none; width:38px; height:38px; border:1px solid var(--border); border-radius:9px; color:var(--primary-text); background:var(--surface); }
.guide-icon svg { width:22px; height:22px; }
.guide-content { max-width:850px; margin:10px auto 30px; border:1px solid var(--border); border-radius:10px; background:var(--surface); overflow-wrap:anywhere; }
.guide-banner { display:flex; align-items:center; gap:14px; min-height:92px; padding:16px 22px; border-bottom:1px solid var(--border); border-radius:10px 10px 0 0; background:var(--surface-soft); }
.guide-banner .guide-icon { width:46px; height:46px; background:transparent; }
.guide-banner .guide-icon svg { width:26px; height:26px; }
.guide-banner h2 { margin:3px 0 0; font-size:20px; line-height:1.3; font-weight:700; }
.guide-steps, .guide-published { padding:0 23px; }
.guide-step { padding:20px 0; }
.guide-step + .guide-step { border-top:1px solid var(--border); }
.guide-step h3, .guide-published h3 { margin:0 0 6px; font-size:17px; font-weight:700; }
.guide-step p { margin:0; color:var(--muted); white-space:pre-wrap; }
.guide-notice { margin:0; padding:12px 23px; color:var(--muted); border-top:1px solid var(--border); }
.guide-footer { display:flex; justify-content:flex-end; padding:12px 23px; border-top:1px solid var(--border); }
.guide-return { display:inline-flex; align-items:center; min-height:38px; padding:0 11px; border:1px solid var(--border); border-radius:7px; color:var(--text); background:var(--surface); font-size:14px; font-weight:700; text-decoration:none; }
.guide-return:hover { background:var(--surface-soft); }
@media(max-width:700px) {
  .guide-heading { min-height:68px; padding:10px; gap:8px; }
  .guide-heading h1 { font-size:20px; }
  .guide-banner { min-height:84px; padding:12px 15px; gap:10px; }
  .guide-steps, .guide-published { padding:0 15px; }
  .guide-step { padding:14px 0; }
  .guide-step h3 { font-size:16px; }
  .guide-footer, .guide-notice { padding:10px 15px; }
}
</style>
