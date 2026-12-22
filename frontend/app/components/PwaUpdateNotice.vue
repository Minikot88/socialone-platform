<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n({
  useScope: 'local',
  messages: {
    th: {
      available: 'มีอัปเดตใหม่', save: 'ทำรายการให้เสร็จหรือบันทึกงานก่อนโหลดหน้าใหม่',
      busy: 'รอให้คำขอปัจจุบันเสร็จสิ้น แล้วลองอัปเดตอีกครั้ง',
      later: 'ไว้ภายหลัง', refresh: 'อัปเดตและโหลดหน้าใหม่',
    },
    en: {
      available: 'An update is available', save: 'Save your work before reloading.',
      busy: 'Wait for the current request to finish, then try again.',
      later: 'Later', refresh: 'Update and reload',
    },
    'zh-hans': {
      available: '有可用更新', save: '请在重新加载前保存当前进度。',
      busy: '请等待当前请求完成后重试。',
      later: '稍后', refresh: '更新并重新加载',
    },
    'zh-hant': {
      available: '有可用更新', save: '請在重新載入前儲存目前的進度。',
      busy: '請等待目前的要求完成後再試一次。',
      later: '稍後', refresh: '更新並重新載入',
    },
    ja: {
      available: 'アップデートがあります', save: '再読み込みする前に作業内容を保存してください。',
      busy: '現在のリクエストが完了してから、もう一度お試しください。',
      later: '後で', refresh: '更新して再読み込み',
    },
    ko: {
      available: '업데이트를 사용할 수 있습니다', save: '페이지를 다시 불러오기 전에 작업을 저장하세요.',
      busy: '현재 요청이 완료되면 다시 시도하세요.',
      later: '나중에', refresh: '업데이트하고 새로고침',
    },
    id: {
      available: 'Pembaruan tersedia', save: 'Simpan pekerjaan Anda sebelum memuat ulang.',
      busy: 'Tunggu hingga permintaan saat ini selesai, lalu coba lagi.',
      later: 'Nanti', refresh: 'Perbarui dan muat ulang',
    },
    ms: {
      available: 'Kemas kini tersedia', save: 'Simpan kerja anda sebelum memuat semula.',
      busy: 'Tunggu sehingga permintaan semasa selesai, kemudian cuba lagi.',
      later: 'Kemudian', refresh: 'Kemas kini dan muat semula',
    },
    vi: {
      available: 'Có bản cập nhật', save: 'Hãy lưu công việc trước khi tải lại trang.',
      busy: 'Hãy đợi yêu cầu hiện tại hoàn tất, sau đó thử lại.',
      later: 'Để sau', refresh: 'Cập nhật và tải lại',
    },
    es: {
      available: 'Hay una actualización disponible', save: 'Guarda tu trabajo antes de recargar la página.',
      busy: 'Espera a que termine la solicitud en curso y vuelve a intentarlo.',
      later: 'Más tarde', refresh: 'Actualizar y recargar',
    },
    pt: {
      available: 'Há uma atualização disponível', save: 'Salve seu trabalho antes de recarregar a página.',
      busy: 'Aguarde a conclusão da solicitação atual e tente novamente.',
      later: 'Mais tarde', refresh: 'Atualizar e recarregar',
    },
    fr: {
      available: 'Une mise à jour est disponible', save: 'Enregistrez votre travail avant de recharger la page.',
      busy: 'Attendez la fin de la requête en cours, puis réessayez.',
      later: 'Plus tard', refresh: 'Mettre à jour et recharger',
    },
    de: {
      available: 'Ein Update ist verfügbar', save: 'Speichere deine Arbeit, bevor du die Seite neu lädst.',
      busy: 'Warte, bis die laufende Anfrage abgeschlossen ist, und versuche es dann erneut.',
      later: 'Später', refresh: 'Aktualisieren und neu laden',
    },
    ar: {
      available: 'يتوفر تحديث', save: 'احفظ عملك قبل إعادة تحميل الصفحة.',
      busy: 'انتظر حتى ينتهي الطلب الحالي، ثم حاول مرة أخرى.',
      later: 'لاحقًا', refresh: 'التحديث وإعادة التحميل',
    },
  },
})

const waitingWorker = shallowRef<ServiceWorker>()
const deferred = ref(false)
const apiBusy = ref(false)
const visible = computed(() => !!waitingWorker.value && !deferred.value)

function clearWorker() {
  waitingWorker.value?.removeEventListener('statechange', handleWorkerState)
  waitingWorker.value = undefined
}

function handleWorkerState() {
  if (waitingWorker.value?.state !== 'installed') clearWorker()
}

function offerUpdate(event: Event) {
  const worker = (event as CustomEvent<{ worker: ServiceWorker }>).detail?.worker
  if (worker?.state !== 'installed' || worker === waitingWorker.value) return
  clearWorker()
  waitingWorker.value = worker
  deferred.value = false
  worker.addEventListener('statechange', handleWorkerState)
}

function activateUpdate() {
  const worker = waitingWorker.value
  if (apiBusy.value || !visible.value || worker?.state !== 'installed') return
  deferred.value = true
  window.dispatchEvent(new CustomEvent('socialone:pwa-activate-update', { detail: { worker } }))
}

function updateApiBusy(event: Event) {
  const pending = (event as CustomEvent<{ pending: number }>).detail?.pending
  if (typeof pending === 'number') apiBusy.value = pending > 0
}

onMounted(() => {
  apiBusy.value = document.documentElement.dataset.socialOneApiBusy === 'true'
  window.addEventListener('socialone:api-activity', updateApiBusy)
  window.addEventListener('socialone:pwa-update', offerUpdate)
})
onUnmounted(() => {
  window.removeEventListener('socialone:api-activity', updateApiBusy)
  window.removeEventListener('socialone:pwa-update', offerUpdate)
  clearWorker()
})
</script>

<template>
  <div class="pwa-update-notice" :class="{ 'pwa-update-notice-visible': visible }">
    <div class="pwa-update-copy" role="status" aria-live="polite" aria-atomic="true">
      <template v-if="visible">
        <strong>{{ t('available') }}</strong>
        <p>{{ t(apiBusy ? 'busy' : 'save') }}</p>
      </template>
    </div>
    <div v-if="visible" class="pwa-update-actions">
      <button type="button" data-test="pwa-update-later" @click="deferred = true">{{ t('later') }}</button>
      <button type="button" class="primary" data-test="pwa-update-refresh" :disabled="apiBusy" @click="activateUpdate">
        {{ t('refresh') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.pwa-update-notice-visible {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: .5rem 1rem;
  inline-size: min(calc(100% - var(--workspace-gutter) * 2), var(--content-width));
  margin: .65rem auto;
  padding: .6rem .8rem;
  border: 1px solid var(--border);
  border-inline-start: .25rem solid var(--electric);
  border-radius: var(--radius-card);
  background: var(--surface-raised);
  overflow-wrap: anywhere;
}

.pwa-update-copy {
  flex: 1 1 16rem;
  min-inline-size: 0;
}

.pwa-update-copy p {
  color: var(--secondary);
  font-size: .875rem;
}

.pwa-update-actions {
  display: flex;
  flex-wrap: wrap;
  gap: .5rem;
}

.pwa-update-actions button {
  min-block-size: var(--touch-control);
}
</style>
