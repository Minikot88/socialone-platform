import { renderToString } from '@vue/server-renderer'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick } from 'vue'
import PwaUpdateNotice from '../src/components/PwaUpdateNotice.vue'
import { makeI18n } from '../src/i18n'

enableAutoUnmount(afterEach)

const updateEvent = 'socialone:pwa-update'
const activateEvent = 'socialone:pwa-activate-update'
const laterButton = '[data-test="pwa-update-later"]'
const refreshButton = '[data-test="pwa-update-refresh"]'

class WaitingWorker extends EventTarget {
  state: ServiceWorkerState = 'installed'
  postMessage = vi.fn()

  changeState(state: ServiceWorkerState) {
    this.state = state
    this.dispatchEvent(new Event('statechange'))
  }
}

function observeActivation() {
  const listener = vi.fn()
  window.addEventListener(activateEvent, listener)
  return { listener, stop: () => window.removeEventListener(activateEvent, listener) }
}

async function announce(worker: WaitingWorker) {
  window.dispatchEvent(new CustomEvent(updateEvent, { detail: { worker } }))
  await nextTick()
}

async function render(locale = 'th') {
  return mount(PwaUpdateNotice, { global: { plugins: [await makeI18n(locale)] } })
}

describe('PWA update notice', () => {
  it('renders on the server with an empty live region and no update actions', async () => {
    const app = createSSRApp(PwaUpdateNotice).use(await makeI18n('th'))
    vi.stubGlobal('window', undefined)
    try {
      const html = await renderToString(app)
      expect(html).toContain('aria-live="polite"')
      expect(html).not.toContain('button')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('announces an installed worker without activating it and forwards only explicit confirmation', async () => {
    const page = await render('en')
    const status = page.get('[aria-live="polite"]').element
    const worker = new WaitingWorker()
    const activation = observeActivation()
    try {
      expect(status.textContent).toBe('')
      await announce(worker)
      expect(page.get('[aria-live="polite"]').element).toBe(status)
      expect(status.textContent).toContain('An update is available')
      expect(status.textContent).toContain('Save your work')
      expect(activation.listener).not.toHaveBeenCalled()
      const refresh = page.get<HTMLButtonElement>(refreshButton)
      expect(refresh.attributes('type')).toBe('button')
      expect(refresh.text()).toBe('Update and reload')
      refresh.element.click()
      refresh.element.click()
      expect(activation.listener).toHaveBeenCalledTimes(1)
      expect(activation.listener.mock.calls[0]?.[0].detail.worker).toBe(worker)
      expect(worker.postMessage).not.toHaveBeenCalled()
    } finally {
      activation.stop()
    }
  })

  it('remembers Later for the same worker and offers a later replacement', async () => {
    const page = await render()
    const first = new WaitingWorker()
    const replacement = new WaitingWorker()
    const activation = observeActivation()
    try {
      await announce(first)
      expect(page.get(laterButton).text()).toBe('ไว้ภายหลัง')
      await page.get(laterButton).trigger('click')
      expect(page.find(refreshButton).exists()).toBe(false)
      expect(activation.listener).not.toHaveBeenCalled()
      expect(first.postMessage).not.toHaveBeenCalled()
      await announce(first)
      expect(page.find(refreshButton).exists()).toBe(false)
      await announce(replacement)
      first.changeState('redundant')
      await page.get(refreshButton).trigger('click')
      expect(activation.listener).toHaveBeenCalledTimes(1)
      expect(activation.listener.mock.calls[0]?.[0].detail.worker).toBe(replacement)
    } finally {
      activation.stop()
    }
  })

  it('blocks activation while requests are pending and lets the user try again after they finish', async () => {
    const dataset = document.documentElement.dataset
    dataset.socialOneApiBusy = 'true'
    const activation = observeActivation()
    function setPending(pending: number) {
      dataset.socialOneApiBusy = String(pending > 0)
      window.dispatchEvent(new CustomEvent('socialone:api-activity', { detail: { pending } }))
    }
    try {
      const page = await render('en')
      await announce(new WaitingWorker())
      const refresh = page.get<HTMLButtonElement>(refreshButton)
      expect(refresh.element.disabled).toBe(true)
      expect(page.get<HTMLButtonElement>(laterButton).element.disabled).toBe(false)
      expect(page.get('[aria-live="polite"]').text()).toContain('Wait for the current request to finish')
      setPending(0)
      await nextTick()
      expect(refresh.element.disabled).toBe(false)
      setPending(1)
      refresh.element.click()
      expect(activation.listener).not.toHaveBeenCalled()
      await nextTick()
      expect(refresh.element.disabled).toBe(true)
      setPending(0)
      await nextTick()
      expect(page.get('[aria-live="polite"]').text()).toContain('Save your work')
      expect(activation.listener).not.toHaveBeenCalled()
      refresh.element.click()
      expect(activation.listener).toHaveBeenCalledTimes(1)
    } finally {
      activation.stop()
      delete dataset.socialOneApiBusy
    }
  })

  it('clears obsolete workers and ignores confirmation after a worker stops waiting', async () => {
    const page = await render()
    const worker = new WaitingWorker()
    const activation = observeActivation()
    try {
      await announce(worker)
      const refresh = page.get<HTMLButtonElement>(refreshButton)
      worker.changeState('redundant')
      refresh.element.click()
      await nextTick()
      await announce(worker)
      expect(page.find(refreshButton).exists()).toBe(false)
      expect(page.get('[aria-live="polite"]').text()).toBe('')
      expect(activation.listener).not.toHaveBeenCalled()
    } finally {
      activation.stop()
    }
  })
})
