import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { v49Screens } from '../app/features/reference-review/v49/screen-registry'

const scriptPath = resolve(process.cwd(), 'scripts/v49-live-visual-audit.mjs')

describe('V49 live visual audit contract', () => {
  it('builds the exact 110 by three viewport by two theme matrix', async () => {
    if (!existsSync(scriptPath)) {
      expect(existsSync(scriptPath), 'visual audit harness must exist').toBe(true)
      return
    }
    const audit = await import(pathToFileURL(scriptPath).href)
    const cases = audit.buildVisualCases(v49Screens)

    expect(audit.VIEWPORTS).toEqual([
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'tablet', width: 820, height: 1024 },
      { name: 'mobile', width: 390, height: 844 },
    ])
    expect(audit.THEMES).toEqual(['light', 'dark'])
    expect(cases).toHaveLength(660)
    expect(new Set(cases.map((item: { screenId: number }) => item.screenId))).toHaveLength(110)
    expect(cases[0]).toMatchObject({ screenId: 1, theme: 'light', viewport: 'desktop', livePath: '/#1', localPath: '/v4/preview/v49/1' })
    expect(cases.at(-1)).toMatchObject({ screenId: 110, theme: 'dark', viewport: 'mobile', livePath: '/#110', localPath: '/v4/preview/v49/110' })
  })

  it('freezes visual noise and computes a real pixel mismatch ratio', async () => {
    if (!existsSync(scriptPath)) {
      expect(existsSync(scriptPath), 'visual audit harness must exist').toBe(true)
      return
    }
    const audit = await import(pathToFileURL(scriptPath).href)
    expect(audit.DETERMINISTIC_CSS).toContain('animation: none')
    expect(audit.DETERMINISTIC_CSS).toContain('caret-color: transparent')

    const white = new Uint8Array([255, 255, 255, 255, 255, 255, 255, 255])
    const halfBlack = new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255])
    expect(audit.pixelMismatchRatio(white, white, 2, 1)).toBe(0)
    expect(audit.pixelMismatchRatio(white, halfBlack, 2, 1)).toBe(0.5)
  })

  it('allows only the published prototype and loopback localhost targets', async () => {
    if (!existsSync(scriptPath)) {
      expect(existsSync(scriptPath), 'visual audit harness must exist').toBe(true)
      return
    }
    const audit = await import(pathToFileURL(scriptPath).href)
    expect(() => audit.assertAuditUrl('https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/#72')).not.toThrow()
    expect(() => audit.assertAuditUrl('http://127.0.0.1:5173/v4/preview/admin/overview')).not.toThrow()
    expect(() => audit.assertAuditUrl('https://example.com/collect')).toThrow(/not allowed/i)
  })

  it('subscribes to the local reload event before triggering Page.reload', () => {
    const source = readFileSync(scriptPath, 'utf8')
    const subscription = source.indexOf("const loaded = this.nextEvent('Page.loadEventFired')", source.indexOf('async reload()'))
    const reload = source.indexOf("await this.send('Page.reload')", subscription)

    expect(subscription).toBeGreaterThan(-1)
    expect(reload).toBeGreaterThan(subscription)
    expect(source).not.toContain('location.reload()')
  })

  it('waits for the canonical Vue screen before capturing local pixels', () => {
    const source = readFileSync(scriptPath, 'utf8')

    expect(source).toContain('async waitForSelector(selector')
    expect(source).toContain("await localSession.waitForSelector('[data-canonical-screen]')")
  })

  it('times out stalled Chrome DevTools operations with the operation name', async () => {
    if (!existsSync(scriptPath)) return
    const audit = await import(pathToFileURL(scriptPath).href)
    await expect(audit.withTimeout(new Promise(() => {}), 'Page.loadEventFired', 5))
      .rejects.toThrow(/Page\.loadEventFired.*5ms/i)
  })

  it('recognises hash-only navigation as same-document navigation', async () => {
    if (!existsSync(scriptPath)) return
    const audit = await import(pathToFileURL(scriptPath).href)
    expect(audit.isSameDocumentNavigation(
      'https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/?qa=1&previewTheme=light#110',
      'https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/?qa=1&previewTheme=light#1',
    )).toBe(true)
    expect(audit.isSameDocumentNavigation(
      'https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/?qa=1&previewTheme=light#1',
      'https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/?qa=1&previewTheme=dark#1',
    )).toBe(false)
  })

  it('resets long-running visual sessions every 20 screens', async () => {
    if (!existsSync(scriptPath)) return
    const audit = await import(pathToFileURL(scriptPath).href)
    expect(audit.shouldResetVisualSession(0)).toBe(false)
    expect(audit.shouldResetVisualSession(19)).toBe(false)
    expect(audit.shouldResetVisualSession(20)).toBe(true)
    expect(audit.shouldResetVisualSession(40)).toBe(true)
  })

  it('chunks a full audit into Chrome-safe shards', async () => {
    if (!existsSync(scriptPath)) return
    const audit = await import(pathToFileURL(scriptPath).href)
    const chunks = audit.chunkScreens(Array.from({ length: 17 }, (_, index) => ({ id: index + 1 })), 8)
    expect(chunks.map(chunk => chunk.length)).toEqual([8, 8, 1])
    expect(chunks.flat().map(screen => screen.id)).toEqual(Array.from({ length: 17 }, (_, index) => index + 1))
  })

  it('keeps before and after shard artifacts independently and exits completed Chrome children', () => {
    const source = readFileSync(scriptPath, 'utf8')

    expect(source).toContain("options.output.replace(/\\.json$/i, `.shard-${shardNumber}.json`)")
    expect(source).toContain('process.exit(0)')
  })
})
