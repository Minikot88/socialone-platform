const preferenceKey = 'socialone-display-preferences'
export type DisplayTheme = 'light' | 'dark' | 'system'

export function displayThemeKey(preview: boolean) {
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
    localStorage.setItem('socialone-theme', document.documentElement.dataset.theme || 'light')
    rememberLocaleCookie(locale)
  } else {
    localStorage.removeItem('socialone-locale')
    localStorage.removeItem('socialone-theme')
    localStorage.setItem(preferenceKey, 'deny')
    document.cookie = 'socialone-display-locale=; Path=/v4/; Max-Age=0; SameSite=Lax'
  }
  document.cookie = 'socialone-locale=; Path=/v4/; Max-Age=0; SameSite=Lax'
}
