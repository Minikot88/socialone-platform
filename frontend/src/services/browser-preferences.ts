const preferenceKey = 'socialone-display-preferences'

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
