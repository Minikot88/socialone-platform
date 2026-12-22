<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { ChevronDown, Globe } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { isNavigationFailure, useRoute, useRouter } from 'vue-router'
import { locales, localizedPath, rememberLocale, stripLocale, localeCode } from '../i18n'
import { api } from '../adapters/http/api'
import { useSession } from '../stores/session'
import { usePublicData } from '../public-data'
const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const session = useSession()
const publicData = usePublicData()
const expanded = ref(false)
const focusedCode = ref(locale.value)
const error = ref('')
const switching = ref(false)
const current = computed(() => locales.find(x => x.code === locale.value))
const pickerId = useId()
const trigger = ref<HTMLButtonElement>()
const control = ref<HTMLElement>()
function dismiss(event: Event) {
 if (!(event.target instanceof Node)) return
 if (!control.value?.contains(event.target)) expanded.value = false
}
onMounted(() => {
 document.addEventListener('pointerdown', dismiss)
 document.addEventListener('focusin', dismiss)
})
onUnmounted(() => {
 document.removeEventListener('pointerdown', dismiss)
 document.removeEventListener('focusin', dismiss)
})
async function toggle() {
 expanded.value = !expanded.value
 if (expanded.value) {
  focusedCode.value = locale.value
  await focusOption(focusedCode.value)
 }
}
async function focusOption(code: string) {
 focusedCode.value = localeCode(code)
 await nextTick()
 control.value?.querySelector<HTMLButtonElement>(`[data-language-code="${code}"]`)?.focus()
}
function close() { expanded.value = false; trigger.value?.focus() }
watch(locale, code => { focusedCode.value = code })
function navigateOptions(event: KeyboardEvent) {
 if (event.key === 'Tab') {
  window.setTimeout(() => {
   if (expanded.value && !control.value?.querySelector('.language-list')?.contains(document.activeElement)) expanded.value = false
  }, 0)
  return
 }
 const options = Array.from(control.value?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])
 const currentIndex = options.indexOf(document.activeElement as HTMLButtonElement)
 let nextIndex = currentIndex
 if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1 + options.length) % options.length
 else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + options.length) % options.length
 else if (event.key === 'Home') nextIndex = 0
 else if (event.key === 'End') nextIndex = options.length - 1
 else return
 event.preventDefault()
 const next = options[nextIndex]
 if (next) void focusOption(locales[nextIndex]!.code)
}
async function select(code: string) {
 if (switching.value) return
 switching.value = true
 error.value = ''
 try {
  const data = publicData.value
  const detail = data?.detail
  let path = stripLocale(route.path)
  const query = { ...route.query }
  if (detail && data && path.startsWith('/' + data.page + '/')) {
   const reference = data.page === 'games' ? detail.id : data.page === 'shop' ? detail.sku : detail.slug
   if (reference) {
    path = '/' + data.page + '/' + encodeURIComponent(String(reference))
    if (['games', 'shop', 'news'].includes(data.page)) query.source_ref = '1'
   }
  } else if (data?.page === 'guides' && data.guide?.slug && path.startsWith('/guides/')) {
   path = '/guides/' + encodeURIComponent(data.guide.slug)
  }
  if (route.params.locale !== code) {
   const navigation = await router.replace({ path: localizedPath(path, code), query, hash: route.hash })
   if (isNavigationFailure(navigation)) throw navigation
  }
  rememberLocale(code)
  expanded.value = false
  // Let the page's route focus and the locale render finish before restoring the opener.
  await nextTick()
  trigger.value?.focus()
  if (session.account) {
   await api('market/account/locale', { body: { locale: code }, csrf: session.account.csrf })
  }
 } catch { error.value = t('common.loadError') }
 finally { switching.value = false }
}
</script>
<template>
 <div ref="control" class="language-control" @keydown.esc.prevent="close">
  <button ref="trigger" type="button" aria-haspopup="menu" :aria-expanded="expanded" :aria-controls="pickerId" :aria-label="current?.nativeName + ' · ' + t('common.chooseLanguage')" @click="toggle">
   <Globe :size="20" aria-hidden="true" />
   <span class="language-name">{{ current?.nativeName }}</span>
   <ChevronDown :size="13" aria-hidden="true" />
  </button>
  <div v-if="expanded" :id="pickerId" class="language-picker">
   <p v-if="locales.some(item => item.review === 'preview')" class="language-status">{{ t('common.translationPending') }}</p>
   <div class="language-list" role="menu" :aria-label="t('common.chooseLanguage')" @keydown="navigateOptions">
    <button v-for="item in locales" :key="item.code" type="button" role="menuitemradio" :data-language-code="item.code" :tabindex="item.code === focusedCode ? 0 : -1" :aria-checked="item.code === locale" :disabled="switching" @click="select(item.code)">
     <bdi :lang="item.htmlLang" :dir="item.dir">{{ item.nativeName }}</bdi>
     <span v-if="item.code === locale" class="language-check" aria-hidden="true">✓</span>
    </button>
   </div>
  </div>
  <p v-if="error" role="alert">{{ error }}</p>
 </div>
</template>
