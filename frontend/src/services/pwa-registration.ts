type PwaLocation = Pick<Location, 'protocol' | 'hostname' | 'port' | 'origin'>

export function pwaRegistrationOptions(location: PwaLocation, baseUrl: string) {
  if (baseUrl !== '/v4/') return undefined
  const localHost = location.hostname === 'localhost'
    || location.hostname === '127.0.0.1'
    || location.hostname === '::1'
    || location.hostname === '[::1]'
  const localPortAllowed = location.port === '8000' || location.port === '18015'
  if (localHost ? !localPortAllowed : location.protocol !== 'https:') return undefined

  return {
    script: new URL('sw.js', location.origin + baseUrl).toString(),
    scope: baseUrl,
    updateViaCache: 'none' as const,
  }
}

type WorkerNotice = CustomEvent<{ worker?: ServiceWorker }>

export function createPwaReloadGate(dependencies: {
  controller: () => ServiceWorker | null
  busy: () => boolean
  reload: () => void
}) {
  let approvedWorker: ServiceWorker | undefined
  let reloading = false
  const tryReload = () => {
    if (reloading || !approvedWorker || dependencies.controller() !== approvedWorker || dependencies.busy()) return
    approvedWorker = undefined
    reloading = true
    dependencies.reload()
  }
  return {
    approve(worker: ServiceWorker) { approvedWorker = worker },
    cancel(worker: ServiceWorker) { if (approvedWorker === worker) approvedWorker = undefined },
    onControllerChange: tryReload,
    onApiActivity: tryReload,
  }
}

export async function registerSocialOnePwa(baseUrl = import.meta.env.BASE_URL) {
  if (typeof window === 'undefined' || !window.isSecureContext || !('serviceWorker' in navigator)) return
  const options = pwaRegistrationOptions(window.location, baseUrl)
  if (!options) return

  try {
    const registration = await navigator.serviceWorker.register(options.script, {
      scope: options.scope,
      updateViaCache: options.updateViaCache,
    })
    const notifyWaiting = () => {
      const worker = registration.waiting
      if (!worker || !navigator.serviceWorker.controller) return
      window.dispatchEvent(new CustomEvent('socialone:pwa-update', { detail: { worker } }))
    }
    registration.addEventListener('updatefound', () => {
      registration.installing?.addEventListener('statechange', notifyWaiting)
    })
    notifyWaiting()
    void registration.update().catch(() => undefined)

    const reloadGate = createPwaReloadGate({
      controller: () => navigator.serviceWorker.controller,
      busy: () => document.documentElement.dataset.socialOneApiBusy === 'true',
      reload: () => window.location.reload(),
    })
    navigator.serviceWorker.addEventListener('controllerchange', reloadGate.onControllerChange)
    window.addEventListener('socialone:api-activity', reloadGate.onApiActivity)
    window.addEventListener('socialone:pwa-activate-update', ((event: WorkerNotice) => {
      const worker = event.detail?.worker
      if (!worker || registration.waiting !== worker || document.documentElement.dataset.socialOneApiBusy === 'true') return
      reloadGate.approve(worker)
      try {
        worker.postMessage({ type: 'SKIP_WAITING' })
      } catch {
        reloadGate.cancel(worker)
      }
    }) as EventListener)
  } catch {
    // PWA support is optional. A registration failure must not block the storefront.
  }
}
