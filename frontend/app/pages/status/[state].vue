<script setup lang="ts">
const route = useRoute()
const states = {
  empty: { title: 'ยังไม่มีข้อมูล', detail: 'รายการจริงจะแสดงที่นี่เมื่อมีข้อมูลที่ได้รับอนุญาต', action: 'กลับหน้าร้าน', to: '/' },
  error: { title: 'เกิดข้อผิดพลาด', detail: 'โหลดข้อมูลไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง', action: 'ลองอีกครั้ง', to: '/' },
  offline: { title: 'ไม่มีการเชื่อมต่ออินเทอร์เน็ต', detail: 'ตรวจสอบเครือข่ายของอุปกรณ์ แล้วลองเปิดหน้านี้อีกครั้ง', action: 'ลองอีกครั้ง', to: '/' },
  denied: { title: 'ไม่มีสิทธิ์เข้าถึง', detail: 'เข้าสู่ระบบด้วยบัญชีที่ได้รับอนุญาตเพื่อดูข้อมูลนี้', action: 'เข้าสู่ระบบ', to: '/auth/login' },
} as const
const screen = computed(() => states[String(route.params.state) as keyof typeof states])
const online = ref(true)
onMounted(() => { online.value = navigator.onLine; window.addEventListener('online', onOnline); window.addEventListener('offline', onOffline) })
onBeforeUnmount(() => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline) })
function onOnline() { online.value = true }
function onOffline() { online.value = false }
function retry() { window.location.reload() }
</script>
<template><section v-if="screen" class="status-page" :aria-labelledby="'status-title'"><span class="status-mark" aria-hidden="true">{{ route.params.state==='denied'?'⊘':route.params.state==='offline'?'⌁':route.params.state==='error'?'!':'◇' }}</span><span class="eyebrow">SOCIALONE · สถานะ</span><h1 id="status-title">{{ screen.title }}</h1><p>{{ screen.detail }}</p><p v-if="route.params.state==='offline'" class="network-state" role="status">{{ online ? 'อุปกรณ์เชื่อมต่อแล้ว' : 'อุปกรณ์ยังออฟไลน์' }}</p><button v-if="route.params.state==='error' || route.params.state==='offline'" class="button-primary" :disabled="route.params.state==='offline'&&!online" @click="retry">{{ screen.action }}</button><NuxtLink v-else class="button-primary" :to="screen.to">{{ screen.action }}</NuxtLink></section><section v-else class="status-page"><h1>ไม่พบหน้าสถานะ</h1><NuxtLink to="/">กลับหน้าร้าน</NuxtLink></section></template>
<style scoped>.status-page{width:min(560px,100%);min-height:340px;display:grid;justify-items:center;align-content:center;gap:12px;margin:42px auto;padding:30px;border:1px solid var(--border);border-radius:13px;background:var(--surface);text-align:center}.status-page h1{margin:0;font-size:24px}.status-page p{margin:0;color:var(--muted);line-height:1.7}.status-mark{display:grid;width:54px;height:54px;place-items:center;border-radius:50%;color:var(--primary);background:var(--surface-soft);font-size:27px}.network-state{font-size:12px}</style>
