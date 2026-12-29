<script setup lang="ts">
const route = useRoute()
const { locale } = useI18n()
const localePath = useLocalePath()
const marks = { empty: '◇', error: '!', offline: '⌁', denied: '⊘' } as const
const state = computed(() => {
  const key = route.params.state
  return typeof key === 'string' && Object.hasOwn(marks, key) ? key as keyof typeof marks : undefined
})
const copy = computed(() => locale.value === 'en' ? {
  home: 'Back to home', store: 'Back to the storefront', help: 'Help Centre', signIn: 'Sign in', retry: 'Try again',
  preview: 'Example status', missing: 'Status page not found', checking: 'Checking the device connection…',
  connected: 'Your device reports a network connection.', disconnected: 'Your device is offline.',
  states: {
    empty: { title: 'No data yet', detail: 'Items will appear here when there is content you can access.' },
    error: { title: 'Something went wrong', detail: 'If a page fails to load, check your connection and try again.' },
    offline: { title: 'No internet connection', detail: 'Check your device connection, then try opening this page again.' },
    denied: { title: 'Access denied', detail: 'Sign in with an account that has permission to view this content.' },
  },
} : {
  home: 'กลับหน้าแรก', store: 'กลับหน้าร้าน', help: 'ศูนย์ช่วยเหลือ', signIn: 'เข้าสู่ระบบ', retry: 'ลองอีกครั้ง',
  preview: 'ตัวอย่างสถานะ', missing: 'ไม่พบหน้าสถานะ', checking: 'กำลังตรวจการเชื่อมต่อของอุปกรณ์…',
  connected: 'อุปกรณ์รายงานว่ามีการเชื่อมต่อเครือข่าย', disconnected: 'อุปกรณ์ยังออฟไลน์',
  states: {
    empty: { title: 'ยังไม่มีข้อมูล', detail: 'รายการจริงจะแสดงที่นี่เมื่อมีข้อมูลที่ได้รับอนุญาต' },
    error: { title: 'เกิดข้อผิดพลาด', detail: 'โหลดข้อมูลไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง' },
    offline: { title: 'ไม่มีการเชื่อมต่ออินเทอร์เน็ต', detail: 'ตรวจสอบเครือข่ายของอุปกรณ์ แล้วลองเปิดหน้านี้อีกครั้ง' },
    denied: { title: 'ไม่มีสิทธิ์เข้าถึง', detail: 'เข้าสู่ระบบด้วยบัญชีที่ได้รับอนุญาตเพื่อดูข้อมูลนี้' },
  },
})
const screen = computed(() => state.value ? copy.value.states[state.value] : undefined)
const preview = computed(() => state.value === 'error' || state.value === 'offline')
const online = ref<boolean>()
const networkText = computed(() => online.value === undefined ? copy.value.checking : online.value ? copy.value.connected : copy.value.disconnected)

function readConnection() {
  online.value = navigator.onLine
}

onMounted(() => {
  readConnection()
  window.addEventListener('online', readConnection)
  window.addEventListener('offline', readConnection)
})
onBeforeUnmount(() => {
  window.removeEventListener('online', readConnection)
  window.removeEventListener('offline', readConnection)
})

function retry() {
  window.location.reload()
}
</script>

<template>
  <section class="status-page" :lang="locale" aria-labelledby="status-title">
    <template v-if="screen && state">
      <span class="status-mark" aria-hidden="true">{{ marks[state] }}</span>
      <span v-if="preview" class="eyebrow">{{ copy.preview }}</span>
      <h1 id="status-title">{{ screen.title }}</h1>
      <p>{{ screen.detail }}</p>
      <p v-if="state === 'offline'" id="status-network" class="network-state" role="status">{{ networkText }}</p>
      <div class="status-actions">
        <template v-if="preview">
          <button
            type="button" class="button-primary" :disabled="online === undefined || (state === 'offline' && !online)"
            :aria-describedby="state === 'offline' ? 'status-network' : undefined" @click="retry"
          >{{ copy.retry }}</button>
          <NuxtLink :to="localePath('/')" class="button-secondary">{{ copy.home }}</NuxtLink>
          <NuxtLink v-if="state === 'error'" :to="localePath('/help')" class="button-secondary">{{ copy.help }}</NuxtLink>
        </template>
        <NuxtLink v-else-if="state === 'denied'" :to="localePath('/auth/login')" class="button-primary">{{ copy.signIn }}</NuxtLink>
        <NuxtLink v-else :to="localePath('/')" class="button-primary">{{ copy.store }}</NuxtLink>
      </div>
    </template>
    <template v-else>
      <h1 id="status-title">{{ copy.missing }}</h1>
      <NuxtLink :to="localePath('/')" class="button-primary">{{ copy.store }}</NuxtLink>
    </template>
  </section>
</template>

<style scoped>
.status-page { width: min(560px, 100%); min-height: 340px; display: grid; justify-items: center; align-content: center; gap: 12px; margin: 42px auto; padding: 30px; border: 1px solid var(--border); border-radius: 13px; background: var(--surface); text-align: center; }
.status-page h1 { margin: 0; font-size: 24px; }
.status-page p { margin: 0; color: var(--muted); line-height: 1.7; }
.status-mark { display: grid; width: 54px; height: 54px; place-items: center; border-radius: 50%; color: var(--primary); background: var(--surface-soft); font-size: 27px; }
.network-state { font-size: 12px; }
.status-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
</style>
