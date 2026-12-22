<script setup lang="ts">
import { Wifi, WifiOff } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

interface NetworkCopy {
  offline: string
  restored: string
}

const copy: Record<string, NetworkCopy> & { th: NetworkCopy } = {
  th: { offline: 'คุณออฟไลน์อยู่ เชื่อมต่ออีกครั้งเพื่อใช้งานต่อ', restored: 'เชื่อมต่อเครือข่ายอีกครั้งแล้ว' },
  en: { offline: 'You’re offline. Reconnect to continue.', restored: 'Network connection restored.' },
  'zh-hans': { offline: '当前处于离线状态，请重新连接网络后继续。', restored: '网络连接已恢复。' },
  'zh-hant': { offline: '目前處於離線狀態，請重新連線後繼續。', restored: '網路連線已恢復。' },
  ja: { offline: 'オフラインです。ネットワークに再接続してください。', restored: 'ネットワーク接続が復旧しました。' },
  ko: { offline: '오프라인 상태입니다. 계속하려면 다시 연결하세요.', restored: '네트워크 연결이 복구되었습니다.' },
  id: { offline: 'Anda sedang offline. Sambungkan kembali untuk melanjutkan.', restored: 'Koneksi jaringan pulih.' },
  ms: { offline: 'Anda di luar talian. Sambung semula untuk meneruskan.', restored: 'Sambungan rangkaian dipulihkan.' },
  vi: { offline: 'Bạn đang ngoại tuyến. Hãy kết nối lại để tiếp tục.', restored: 'Đã khôi phục kết nối mạng.' },
  es: { offline: 'No tienes conexión. Vuelve a conectarte para continuar.', restored: 'Se ha restablecido la conexión de red.' },
  pt: { offline: 'Você está offline. Reconecte-se para continuar.', restored: 'Conexão de rede restabelecida.' },
  fr: { offline: 'Vous êtes hors ligne. Reconnectez-vous pour continuer.', restored: 'Connexion réseau rétablie.' },
  de: { offline: 'Du bist offline. Stelle die Verbindung wieder her, um fortzufahren.', restored: 'Netzwerkverbindung wiederhergestellt.' },
  ar: { offline: 'أنت غير متصل بالإنترنت. أعد الاتصال للمتابعة.', restored: 'تمت استعادة الاتصال بالشبكة.' },
}

const { locale } = useI18n({ useScope: 'global' })
const state = ref<'offline' | 'restored'>()
const label = computed(() => state.value && (copy[locale.value] ?? copy.th)[state.value])
let resetTimer: number | undefined

function showOffline() {
  window.clearTimeout(resetTimer)
  state.value = 'offline'
}

function showRestored() {
  if (state.value !== 'offline') return
  state.value = 'restored'
  resetTimer = window.setTimeout(() => { state.value = undefined }, 5000)
}

onMounted(() => {
  if (!navigator.onLine) showOffline()
  window.addEventListener('offline', showOffline)
  window.addEventListener('online', showRestored)
})

onUnmounted(() => {
  window.removeEventListener('offline', showOffline)
  window.removeEventListener('online', showRestored)
  window.clearTimeout(resetTimer)
})
</script>

<template>
  <div role="status" aria-atomic="true">
    <p v-if="state" class="pwa-network-status" :data-state="state">
      <WifiOff v-if="state === 'offline'" :size="18" aria-hidden="true" />
      <Wifi v-else :size="18" aria-hidden="true" />
      <span>{{ label }}</span>
    </p>
  </div>
</template>

<style scoped>
.pwa-network-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .45rem;
  padding-block: .45rem;
  padding-inline: max(.75rem, env(safe-area-inset-left), env(safe-area-inset-right));
  border-block-end: 1px solid var(--border);
  background: var(--soft);
  color: var(--warning);
  font-size: .875rem;
  overflow-wrap: anywhere;
}
.pwa-network-status[data-state='restored'] { color: var(--success); }
.pwa-network-status svg { flex: none; }
</style>
