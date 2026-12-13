import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import PwaNetworkStatus from '../src/components/PwaNetworkStatus.vue'
import { makeI18n } from '../src/i18n'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function render(locale = 'th') {
  return mount(PwaNetworkStatus, { global: { plugins: [await makeI18n(locale)] } })
}

describe('PWA network status', () => {
  it('announces offline and restored network states accessibly', async () => {
    vi.stubGlobal('navigator', { onLine: true })
    const page = await render('en')

    expect(page.get('[role="status"]').attributes('aria-atomic')).toBe('true')
    expect(page.find('.pwa-network-status').exists()).toBe(false)

    window.dispatchEvent(new Event('offline'))
    await nextTick()
    expect(page.find('[data-state="offline"]').text()).toContain('You’re offline. Reconnect to continue.')

    window.dispatchEvent(new Event('online'))
    await nextTick()
    expect(page.find('[data-state="restored"]').text()).toContain('Network connection restored.')
  })

  it('shows offline state on initial render and falls back to Thai for an unknown locale', async () => {
    vi.stubGlobal('navigator', { onLine: false })
    const page = await render('unknown')

    expect(page.find('[data-state="offline"]').text()).toContain('คุณออฟไลน์อยู่ เชื่อมต่ออีกครั้งเพื่อใช้งานต่อ')
  })

  it('clears the restored message after five seconds', async () => {
    vi.stubGlobal('navigator', { onLine: true })
    const page = await render()
    vi.useFakeTimers()

    window.dispatchEvent(new Event('offline'))
    await nextTick()
    window.dispatchEvent(new Event('online'))
    await nextTick()
    expect(page.find('[data-state="restored"]').exists()).toBe(true)

    await vi.advanceTimersByTimeAsync(5000)
    await nextTick()
    expect(page.find('.pwa-network-status').exists()).toBe(false)
  })
})
