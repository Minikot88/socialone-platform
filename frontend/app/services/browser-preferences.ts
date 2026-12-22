const preferenceKey = 'socialone-display-preferences'
export type DisplayTheme = 'light' | 'dark' | 'system'

export function displayThemeKey(preview: boolean) {
  if (!preview && import.meta.env.VITE_LOCAL_FRONTEND === '1' && typeof window !== 'undefined') {
    try {
      const qa = new URLSearchParams(window.location.search).get('qa')
      if (qa === '1' || qa === '0') sessionStorage.setItem('socialone-v49:qa-mode', qa)
      if (sessionStorage.getItem('socialone-v49:qa-mode') === '1') return 'socialone-theme:qa'
    } catch { /* Storage can be unavailable. */ }
  }
  return preview ? 'socialone-preview-dark' : 'socialone-theme'
}

export function readDisplayTheme(preview: boolean): DisplayTheme | undefined {
  if (!preview && !remembersDisplay()) return
  try {
    const value = localStorage.getItem(displayThemeKey(preview))
    if (value === 'system') return value
    if (value === 'dark' || value === 'true') return 'dark'
    if (value === 'light' || value === 'false') return 'light'
  } catch { /* Theme is still available for the current visit. */ }
}

export function changeDisplayTheme(mode: DisplayTheme, preview: boolean) {
  if (preview || remembersDisplay()) {
    try { localStorage.setItem(displayThemeKey(preview), mode) }
    catch { /* Theme is still available for the current visit. */ }
  }
  window.dispatchEvent(new CustomEvent('socialone:display-theme', { detail: { mode, preview } }))
}

export function rememberLocaleCookie(locale: string) {
  document.cookie = 'socialone-display-locale=' + encodeURIComponent(locale) + '; Path=/v4/; Max-Age=31536000; SameSite=Lax'
}

export function remembersDisplay(): boolean {
  try { return localStorage.getItem(preferenceKey) === 'allow' }
  catch { return false }
}

export function saveDisplayPreference(allow: boolean, locale: string) {
  if (allow) {
    localStorage.setItem(preferenceKey, 'allow')
    localStorage.setItem('socialone-locale', locale)
    localStorage.setItem(displayThemeKey(false), document.documentElement.dataset.theme || 'light')
    rememberLocaleCookie(locale)
  } else {
    localStorage.removeItem('socialone-locale')
    localStorage.removeItem(displayThemeKey(false))
    localStorage.setItem(preferenceKey, 'deny')
    document.cookie = 'socialone-display-locale=; Path=/v4/; Max-Age=0; SameSite=Lax'
  }
  document.cookie = 'socialone-locale=; Path=/v4/; Max-Age=0; SameSite=Lax'
}
