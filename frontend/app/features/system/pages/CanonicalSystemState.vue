<script setup lang="ts">
import { computed, ref } from 'vue'
import { AlertTriangle, CircleOff, LockKeyhole, WifiOff } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import LocaleLink from '../../../components/navigation/LocaleLink.vue'
import { localeCode, localizedPath } from '../../../i18n'

const route = useRoute()
const router = useRouter()
const { locale } = useI18n()
const retried = ref(false)
const state = computed(() => String(route.meta.canonicalState ?? 'empty'))
const copy = computed(() => {
  const th = locale.value === 'th'
  const messages = {
    empty: { icon: CircleOff, title: th ? 'ยังไม่มีข้อมูล' : 'No information yet', body: th ? 'รายการจะปรากฏที่นี่เมื่อมีข้อมูล' : 'Items will appear here when data is available.', action: th ? 'กลับหน้าร้าน' : 'Return to storefront' },
    error: { icon: AlertTriangle, title: th ? 'เกิดข้อผิดพลาด' : 'Something went wrong', body: th ? 'ไม่สามารถโหลดข้อมูลได้ในขณะนี้ โปรดลองอีกครั้ง' : 'We could not load this page. Please try again.', action: th ? 'ลองอีกครั้ง' : 'Try again' },
    offline: { icon: WifiOff, title: th ? 'ไม่มีการเชื่อมต่ออินเทอร์เน็ต' : 'You are offline', body: th ? 'ตรวจสอบการเชื่อมต่อแล้วลองโหลดข้อมูลอีกครั้ง' : 'Check your connection, then try loading the page again.', action: th ? 'ลองเชื่อมต่ออีกครั้ง' : 'Try again' },
    denied: { icon: LockKeyhole, title: th ? 'ไม่มีสิทธิ์เข้าถึง' : 'Access denied', body: th ? 'เข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์เพื่อดำเนินการต่อ' : 'Sign in with an account that has permission to continue.', action: th ? 'เข้าสู่ระบบ' : 'Sign in' },
  } as const
  return messages[state.value as keyof typeof messages] ?? messages.empty
})

async function retry() {
  if (state.value === 'denied') {
    await router.push(localizedPath('/login', localeCode(locale.value)))
    return
  }
  if (state.value === 'empty') {
    await router.push('/')
    return
  }
  retried.value = true
  if (typeof window !== 'undefined' && window.location) window.location.reload()
}
</script>

<template>
  <main class="system-state page-container" :data-state="state">
    <section class="system-state__panel" :class="{ 'system-state__panel--alert': state === 'error' || state === 'denied' }">
      <component :is="copy.icon" class="system-state__icon" aria-hidden="true" />
      <h1>{{ copy.title }}</h1>
      <p>{{ copy.body }}</p>
      <p v-if="retried" class="system-state__retry" role="status">{{ locale === 'th' ? 'กำลังลองโหลดหน้าอีกครั้ง' : 'Trying to reload the page' }}</p>
      <div class="system-state__actions">
        <button v-if="state !== 'empty'" type="button" @click="retry">{{ copy.action }}</button>
        <LocaleLink v-else to="/">{{ copy.action }}</LocaleLink>
        <LocaleLink v-if="state === 'error' || state === 'offline'" to="/support">{{ locale === 'th' ? 'ติดต่อฝ่ายช่วยเหลือ' : 'Contact support' }}</LocaleLink>
      </div>
    </section>
  </main>
</template>

<style scoped>
.system-state { display: grid; min-block-size: 62vh; place-items: center; padding-block: clamp(2rem, 8vh, 6rem); }
.system-state__panel { inline-size: min(100%, 42rem); padding: clamp(1.5rem, 5vw, 3rem); border: 1px solid var(--border); border-radius: var(--radius-card, 1rem); background: linear-gradient(145deg, var(--surface-raised), var(--surface-sunken)); text-align: center; box-shadow: var(--shadow-card); }
.system-state__panel--alert { border-color: color-mix(in srgb, var(--danger, #d34d58) 45%, var(--border)); }
.system-state__icon { inline-size: 2.75rem; block-size: 2.75rem; color: var(--electric-strong, #2878d0); }
.system-state__panel--alert .system-state__icon { color: var(--danger, #d34d58); }
.system-state h1 { margin-block: 1rem .5rem; }
.system-state p { color: var(--secondary); }
.system-state__retry { font-weight: 650; }
.system-state__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: .75rem; margin-block-start: 1.5rem; }
.system-state__actions :is(a, button) { display: inline-flex; min-block-size: 2.75rem; align-items: center; justify-content: center; padding: .65rem 1rem; border: 1px solid var(--border); border-radius: var(--radius-control, .65rem); color: var(--text); background: var(--surface-raised); font: inherit; font-weight: 700; text-decoration: none; cursor: pointer; }
.system-state__actions :is(a, button):focus-visible { outline: 3px solid var(--electric-strong, #2878d0); outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .system-state *, .system-state *::before, .system-state *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; } }
</style>
