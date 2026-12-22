import { ref } from 'vue'

export type V49Theme = 'light' | 'dark'

const storageKey = 'socialone-v49-theme'

function savedTheme(): V49Theme {
  if (typeof localStorage === 'undefined') return 'light'
  return localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light'
}

export function useV49Theme() {
  const theme = ref<V49Theme>(savedTheme())

  function toggleTheme() {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
    if (typeof localStorage !== 'undefined') localStorage.setItem(storageKey, theme.value)
  }

  return { theme, toggleTheme }
}
