import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const offlinePage = readFileSync(resolve(process.cwd(), 'public/offline.html'), 'utf8')
const serviceWorker = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8')

describe('offline fallback page', () => {
  it('has a safe, localized offline fallback for all supported languages', () => {
    expect(offlinePage).toMatch(/<html[^>]+data-offline-locale="__LOCALE__"/i)
    expect(offlinePage).toMatch(/<meta[^>]+name="viewport"/i)
    expect(offlinePage).toMatch(/<main\b/i)
    expect(offlinePage).toMatch(/<h1\b[^>]*>[^<]+<\/h1>/i)
    expect(offlinePage).toMatch(/href="\/v4\/"/i)
    expect(offlinePage).toContain('Your account, prices and orders are not available offline.')
    expect(offlinePage).not.toMatch(/(?:src|href)="https?:\/\//i)
    expect(serviceWorker).toContain(".replaceAll('__LOCALE__', locale)")
    for (const locale of ['th', 'en', 'ar', 'de', 'es', 'fr', 'id', 'ja', 'ko', 'ms', 'pt', 'vi', 'zh-hans', 'zh-hant']) {
      expect(serviceWorker).toContain(`'${locale}'`)
      expect(offlinePage).toMatch(new RegExp(`['\"]?${locale}['\"]?:`))
    }
  })
})
