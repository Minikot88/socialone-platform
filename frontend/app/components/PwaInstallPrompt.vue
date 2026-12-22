<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, shallowRef, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import brandIcon from '../assets/icons/brand-icon.svg'

interface InstallCopy {
  install: string
  safari: string
  openAsApp: string
  unavailable: string
}

// Keep the install labels together with the platform-specific instructions.
const copy: Record<string, InstallCopy> & { th: InstallCopy } = {
  th: {
    install: 'ติดตั้ง SocialOne',
    safari: 'ใน Safari ให้แตะ “แชร์” แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”',
    openAsApp: 'หากพบตัวเลือก “เปิดเป็นเว็บแอป” ให้เปิดใช้งาน แล้วแตะ “เพิ่ม”',
    unavailable: 'เปิดหน้าต่างติดตั้งไม่ได้ ลองติดตั้งจากเมนูเบราว์เซอร์',
  },
  en: {
    install: 'Install SocialOne',
    safari: 'In Safari, tap Share, then Add to Home Screen.',
    openAsApp: 'Turn on Open as Web App if available, then tap Add.',
    unavailable: 'The install prompt could not open. Try installing from your browser menu.',
  },
  'zh-hans': {
    install: '安装 SocialOne',
    safari: '在 Safari 中轻点“共享”，然后选择“添加到主屏幕”。',
    openAsApp: '如果显示“作为网页 App 打开”，请开启它，然后轻点“添加”。',
    unavailable: '无法打开安装提示。请尝试从浏览器菜单安装。',
  },
  'zh-hant': {
    install: '安裝 SocialOne',
    safari: '在 Safari 中點一下「分享」，然後選擇「加入主畫面」。',
    openAsApp: '如有「以網頁 App 開啟」選項，請將它開啟，再點一下「加入」。',
    unavailable: '無法開啟安裝提示。請嘗試從瀏覽器選單安裝。',
  },
  ja: {
    install: 'SocialOne をインストール',
    safari: 'Safari で「共有」をタップし、「ホーム画面に追加」を選択します。',
    openAsApp: '「Webアプリとして開く」が表示されたらオンにし、「追加」をタップします。',
    unavailable: 'インストール画面を開けませんでした。ブラウザーのメニューからお試しください。',
  },
  ko: {
    install: 'SocialOne 설치',
    safari: 'Safari에서 공유를 탭한 뒤 홈 화면에 추가를 선택하세요.',
    openAsApp: '웹 앱으로 열기 옵션이 있으면 켠 다음 추가를 탭하세요.',
    unavailable: '설치 창을 열 수 없습니다. 브라우저 메뉴에서 설치해 보세요.',
  },
  id: {
    install: 'Instal SocialOne',
    safari: 'Di Safari, ketuk Bagikan, lalu Tambahkan ke Layar Utama.',
    openAsApp: 'Aktifkan Buka sebagai App Web jika tersedia, lalu ketuk Tambah.',
    unavailable: 'Dialog instalasi tidak dapat dibuka. Coba instal dari menu browser.',
  },
  ms: {
    install: 'Pasang SocialOne',
    safari: 'Dalam Safari, ketik Kongsi, kemudian Tambah ke Skrin Utama.',
    openAsApp: 'Hidupkan Buka sebagai App Web jika tersedia, kemudian ketik Tambah.',
    unavailable: 'Dialog pemasangan tidak dapat dibuka. Cuba pasang melalui menu pelayar.',
  },
  vi: {
    install: 'Cài đặt SocialOne',
    safari: 'Trong Safari, chạm vào Chia sẻ, rồi chọn Thêm vào MH chính.',
    openAsApp: 'Bật Mở dưới dạng ứng dụng web nếu có, rồi chạm vào Thêm.',
    unavailable: 'Không mở được hộp thoại cài đặt. Hãy thử cài đặt từ menu trình duyệt.',
  },
  es: {
    install: 'Instalar SocialOne',
    safari: 'En Safari, toca Compartir y elige Añadir a pantalla de inicio.',
    openAsApp: 'Activa Abrir como app web si aparece y toca Añadir.',
    unavailable: 'No se pudo abrir el aviso de instalación. Prueba desde el menú del navegador.',
  },
  pt: {
    install: 'Instalar SocialOne',
    safari: 'No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.',
    openAsApp: 'Ative Abrir como App da Web, se disponível, e toque em Adicionar.',
    unavailable: 'Não foi possível abrir a janela de instalação. Tente instalar pelo menu do navegador.',
  },
  fr: {
    install: 'Installer SocialOne',
    safari: 'Dans Safari, touchez Partager, puis Sur l’écran d’accueil.',
    openAsApp: 'Activez Ouvrir comme app web si l’option apparaît, puis touchez Ajouter.',
    unavailable: 'La fenêtre d’installation ne s’est pas ouverte. Essayez depuis le menu de votre navigateur.',
  },
  de: {
    install: 'SocialOne installieren',
    safari: 'Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“.',
    openAsApp: 'Aktiviere „Als Web-App öffnen“, falls verfügbar, und tippe auf „Hinzufügen“.',
    unavailable: 'Das Installationsfenster konnte nicht geöffnet werden. Versuche es über das Browsermenü.',
  },
  ar: {
    install: 'تثبيت SocialOne',
    safari: 'في Safari، اضغط على «مشاركة»، ثم اختر «إضافة إلى الشاشة الرئيسية».',
    openAsApp: 'فعّل «فتح كتطبيق ويب» إذا ظهر الخيار، ثم اضغط على «إضافة».',
    unavailable: 'تعذر فتح نافذة التثبيت. جرّب التثبيت من قائمة المتصفح.',
  },
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

const { locale, t } = useI18n({ useScope: 'global' })
const labels = computed(() => copy[locale.value] ?? copy.th)
const promptEvent = shallowRef<InstallPromptEvent>()
const installed = ref(false)
const standalone = ref(false)
const online = ref(true)
const iosSafari = ref(false)
const dismissed = ref(false)
const expanded = ref(false)
const prompting = ref(false)
const failed = ref(false)
const instructionsId = useId()
let displayMode: MediaQueryList | undefined

const showPrompt = computed(() => online.value && !dismissed.value && !installed.value && !standalone.value &&
  (promptEvent.value !== undefined || iosSafari.value || failed.value))

function onInstallAvailable(event: Event) {
  const candidate = event as InstallPromptEvent
  if (typeof candidate.prompt !== 'function' || dismissed.value || installed.value || standalone.value) return
  candidate.preventDefault()
  failed.value = false
  promptEvent.value = candidate
}

function onInstalled() {
  installed.value = true
  promptEvent.value = undefined
}

function syncDisplayMode() {
  const device = navigator as Navigator & { standalone?: boolean }
  standalone.value = displayMode?.matches === true || device.standalone === true
}

function syncConnection() {
  online.value = navigator.onLine
}

async function install() {
  const candidate = promptEvent.value
  if (!candidate) {
    expanded.value = !expanded.value
    return
  }
  if (prompting.value) return
  prompting.value = true
  try {
    await candidate.prompt()
  } catch {
    failed.value = true
  } finally {
    if (promptEvent.value === candidate) promptEvent.value = undefined
    prompting.value = false
  }
}

function dismiss() {
  dismissed.value = true
  promptEvent.value = undefined
}

onMounted(() => {
  displayMode = window.matchMedia?.('(display-mode: standalone)')
  displayMode?.addEventListener?.('change', syncDisplayMode)
  syncDisplayMode()
  syncConnection()
  const { userAgent, maxTouchPoints } = navigator
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  // iPadOS can identify as a desktop Mac. Safari has its own version token.
  iosSafari.value = window.isSecureContext && ios && /Version\/\S+.*Safari\//.test(userAgent)
  window.addEventListener('beforeinstallprompt', onInstallAvailable)
  window.addEventListener('appinstalled', onInstalled)
  window.addEventListener('offline', syncConnection)
  window.addEventListener('online', syncConnection)
})

onUnmounted(() => {
  displayMode?.removeEventListener?.('change', syncDisplayMode)
  window.removeEventListener('beforeinstallprompt', onInstallAvailable)
  window.removeEventListener('appinstalled', onInstalled)
  window.removeEventListener('offline', syncConnection)
  window.removeEventListener('online', syncConnection)
})
</script>

<template>
  <div v-if="showPrompt" class="pwa-install-prompt">
    <img :src="brandIcon" width="36" height="36" alt="" class="pwa-install-icon">
    <div class="pwa-install-content">
      <button
        v-if="!failed || iosSafari"
        type="button"
        class="pwa-install-action"
        :disabled="prompting"
        :aria-expanded="iosSafari && !promptEvent ? expanded : undefined"
        :aria-controls="iosSafari && !promptEvent ? instructionsId : undefined"
        @click="install"
      >{{ labels.install }}</button>
      <div v-if="iosSafari && !promptEvent" v-show="expanded" :id="instructionsId" class="pwa-install-details">
        <p>{{ labels.safari }}</p>
        <p>{{ labels.openAsApp }}</p>
      </div>
      <p v-if="failed" role="status" class="pwa-install-details">{{ labels.unavailable }}</p>
    </div>
    <button type="button" class="pwa-install-dismiss" :aria-label="t('common.close')" @click="dismiss">
      <X :size="18" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.pwa-install-prompt {
  --pwa-install-gutter: max(.75rem, env(safe-area-inset-left), env(safe-area-inset-right));
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: .55rem;
  inline-size: min(calc(100% - 2 * var(--pwa-install-gutter)), 29rem);
  margin: .65rem auto;
  padding-block: .35rem;
  padding-inline: .65rem .45rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  background: var(--surface);
  box-shadow: var(--shadow-card);
  color: var(--ink);
}
.pwa-install-icon { margin-block-start: .25rem; }
.pwa-install-action,
.pwa-install-dismiss {
  min-block-size: var(--touch-control);
  padding: .2rem;
  border: 0;
  background: transparent;
}
.pwa-install-action { color: var(--link); text-align: start; overflow-wrap: anywhere; }
.pwa-install-dismiss { display: grid; place-items: center; min-inline-size: var(--touch-control); }
.pwa-install-details { margin: 0 0 .35rem; color: var(--secondary); font-size: .875rem; overflow-wrap: anywhere; }
.pwa-install-content > p.pwa-install-details { padding-block-start: .5rem; }
</style>
