import { getCurrentInstance } from 'vue'
import { localeCode, locales, messagesFor } from '../../i18n'
export interface User {
  id: number
  name: string
  email: string
  role: 'admin' | 'customer'
  membership: string
  balance: number
  csrf: string
  permissions: string[]
}

export interface Identity {
  user: User | null
  demo_enabled?: boolean
}

export interface Service {
  source?: 'mock' | '24social'
  id: number
  name: string
  platform: string
  category: string
  price: number
  unit: string
  description: string
  minimum?: number
  maximum?: number
  active?: boolean
  published?: boolean
}

export interface ServiceQuote {
  subtotal: number
  total: number
  discount: number
  minimum_applied: boolean
}

export interface ServiceOrder {
  id: number
  service_name: string
  target: string
  quantity: number
  total: number
  status: string
  created: string
}

export interface Game {
  image_credit?: string | null
  assets?: import('../../services/market').PublicAsset[]
  image_alt?: string | null
  image?: string | null
  id: number
  name: string
  description: string
  category: string | null
  source: 'live' | 'mock'
  packages: { id: number; name: string; retail: number; image?: string | null; image_alt?: string | null; image_credit?: string | null }[]
}

export interface GameOrder {
  id: number
  game_name: string
  package_name: string
  uid: string
  status: string
  retail: number
  created: string
}

export interface Wallet {
  balance: number
  ledger: { reference: string; kind: string; amount: number; created: string }[]
}

export interface AdminStats {
  total_users?: number
  active_users?: number
  orders?: number
  test_revenue?: number
}

type CaptureSessionCheck = () => (() => Promise<void>) | undefined
let captureSessionCheck: CaptureSessionCheck | undefined
let apiRequestsInFlight = 0

function publishApiActivity() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  document.documentElement.dataset.socialOneApiBusy = apiRequestsInFlight > 0 ? 'true' : 'false'
  window.dispatchEvent(new CustomEvent('socialone:api-activity', {
    detail: { pending: apiRequestsInFlight },
  }))
}

export function observeUnauthorized(capture: CaptureSessionCheck) {
  captureSessionCheck = capture
  return () => { if (captureSessionCheck === capture) captureSessionCheck = undefined }
}

export async function api<T>(
  route: string,
  options?: { body: object; csrf?: string; method?: 'POST' | 'PUT' },
): Promise<T> {
  if (import.meta.env.VITE_LOCAL_FRONTEND === '1') {
    if (typeof window !== 'undefined' && !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) {
      throw new Error('Local fixtures require a loopback host')
    }
    const { localCatalogResponse } = await import('../mock/local-catalog')
    const result = localCatalogResponse(route, options)
    if (result === undefined) throw new Error('This service is unavailable in the local catalog')
    if (typeof document !== 'undefined') document.documentElement.dataset.fixtures = 'true'
    return result as T
  }
  apiRequestsInFlight += 1
  publishApiActivity()
  try {
    // These routes establish or inspect an identity rather than requiring one.
    const checkSession = ['login', 'register', 'me'].includes(route) ? undefined : captureSessionCheck?.()
    const response = await fetch('/api/v1/' + route, {
      method: options ? options.method ?? 'POST' : 'GET',
      credentials: 'same-origin',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: options
        ? { 'Content-Type': 'application/json', 'X-CSRF-Token': options.csrf ?? '' }
        : undefined,
      body: options ? JSON.stringify(options.body) : undefined,
    }).catch(async failure => {
      throw new Error(await requestError(), { cause: failure })
    })
    document.documentElement.dataset.fixtures = response.headers.get('X-SocialOne-Fixtures') === '1' ? 'true' : 'false'
    if (!response.ok) {
      if (response.status === 401) await checkSession?.()
      const data: { error?: unknown } = await response.json().catch(() => ({}))
      const source = typeof data.error === 'string' ? data.error : undefined
      throw Object.assign(new Error(await requestError(response.status, source), { cause: source }), { status: response.status })
    }
    return response.json()
  } finally {
    apiRequestsInFlight = Math.max(0, apiRequestsInFlight - 1)
    publishApiActivity()
  }
}

export async function uploadAsset<T>(file: File, metadata: object, csrf: string): Promise<T> {
  apiRequestsInFlight += 1
  publishApiActivity()
  try {
    const checkSession = captureSessionCheck?.()
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(metadata))))
    const response = await fetch('/api/v1/market/staff/assets/upload', {
      method: 'POST', credentials: 'same-origin', redirect: 'error', signal: AbortSignal.timeout(30000),
      headers: { 'Content-Type': file.type, 'X-CSRF-Token': csrf, 'X-Asset-Metadata': encoded }, body: file,
    }).catch(async failure => { throw new Error(await requestError(), { cause: failure }) })
    if (!response.ok) {
      if (response.status === 401) await checkSession?.()
      const data: { error?: unknown } = await response.json().catch(() => ({}))
      throw new Error(await requestError(response.status, typeof data.error === 'string' ? data.error : undefined))
    }
    return response.json()
  } finally {
    apiRequestsInFlight = Math.max(0, apiRequestsInFlight - 1)
    publishApiActivity()
  }
}

export async function requestError(status = 0, source?: string) {
 const code = localeCode(document.documentElement.lang)
 const messages = await messagesFor(code) as Record<string, Record<string, string>>
 if (status === 401) return messages.errors?.unauthorized
 if (status === 403) return messages.errors?.forbidden
 if (status === 404) return messages.common?.notFound
 if (status === 429) return messages.errors?.rateLimited
 if (status === 400 || status === 422) {
   if (code === 'th' && source) return source
   return messages.validation?.invalid
 }
 // Keep Thai server details actionable, but never expose a Thai-only conflict
 // string on another locale until backend conflicts have stable typed codes.
 if (status === 409 && source) return code === 'th' ? source : messages.errors?.conflict
 // Never expose server exception text or infrastructure details from 5xx responses.
 return messages.common?.loadError
}

const formatters = new Map<string, Intl.NumberFormat>()
export function displayLocale() {
 const code = getCurrentInstance()?.appContext.config.globalProperties.$i18n?.locale
 return locales.find(x => x.code === code)?.htmlLang || 'th'
}
export function money(satang: number) {
 const code = displayLocale()
 if (!formatters.has(code)) formatters.set(code, new Intl.NumberFormat(code, { style: 'currency', currency: 'THB' }))
 return formatters.get(code)!.format(satang / 100)
}
