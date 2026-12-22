import { onMounted, onUnmounted, ref } from 'vue'
import { changeDisplayTheme, readDisplayTheme, type DisplayTheme } from '../../../services/browser-preferences'

export type V49Theme = 'light' | 'dark'

function savedTheme(): V49Theme {
  const mode = readDisplayTheme(true)
  return mode === 'dark' || (mode === 'system' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'
}

export function useV49Theme() {
  const theme = ref<V49Theme>(savedTheme())
  function sync(event: Event) {
    const detail = (event as CustomEvent<{ mode: DisplayTheme; preview: boolean }>).detail
    if (!detail.preview) return
    theme.value = detail.mode === 'system' ? savedTheme() : detail.mode
  }
  onMounted(() => window.addEventListener('socialone:display-theme', sync))
  onUnmounted(() => window.removeEventListener('socialone:display-theme', sync))

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
    if (typeof window !== 'undefined') changeDisplayTheme(theme.value, true)
  }

  return { theme, toggleTheme }
}
