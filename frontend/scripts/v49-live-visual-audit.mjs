import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import pixelmatch from 'pixelmatch'
import pngjs from 'pngjs'

const { PNG } = pngjs
const scriptDir = dirname(fileURLToPath(import.meta.url))
const frontendDir = resolve(scriptDir, '..')

export const VIEWPORTS = Object.freeze([
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 820, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
])
export const THEMES = Object.freeze(['light', 'dark'])
export const DETERMINISTIC_CSS = `
*,*::before,*::after{animation: none!important;transition: none!important;scroll-behavior: auto!important;caret-color: transparent!important}
html{scroll-behavior: auto!important}
video{visibility: hidden!important}
`

export function localPathFor(screen) {
  return `/v4/preview/v49/${screen.id}`
}

export function buildVisualCases(screens) {
  return THEMES.flatMap(theme => VIEWPORTS.flatMap(viewport => screens.map(screen => ({
    screenId: screen.id,
    role: screen.role,
    theme,
    viewport: viewport.name,
    width: viewport.width,
    height: viewport.height,
    livePath: `/#${screen.id}`,
    localPath: localPathFor(screen),
  }))))
}

export function pixelMismatchRatio(livePixels, localPixels, width, height, outputPixels) {
  if (livePixels.length !== localPixels.length) throw new Error('Pixel buffers must have equal length')
  const different = pixelmatch(livePixels, localPixels, outputPixels || null, width, height, {
    threshold: 0.1,
    includeAA: false,
    alpha: 0.5,
  })
  return different / (width * height)
}

export function assertAuditUrl(value) {
  const url = new URL(value)
  const live = url.protocol === 'https:' && url.hostname === 'socialone-marketplace-mockup.cuppedmonk4.chatgpt.site'
  const local = url.protocol === 'http:' && url.hostname === '127.0.0.1'
  if (!live && !local) throw new Error(`Audit URL is not allowed: ${url.origin}`)
  return url
}

export function withTimeout(promise, operation, timeoutMs = 20000) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${operation} timed out after ${timeoutMs}ms`)), timeoutMs)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

export function isSameDocumentNavigation(currentValue, nextValue) {
  const current = new URL(currentValue)
  const next = new URL(nextValue)
  return current.origin === next.origin && current.pathname === next.pathname && current.search === next.search
}

export function shouldResetVisualSession(screenIndex, interval = 20) {
  return screenIndex > 0 && screenIndex % interval === 0
}

export function chunkScreens(screens, size) {
  if (!Number.isInteger(size) || size < 1) throw new Error('Shard size must be a positive integer')
  const chunks = []
  for (let index = 0; index < screens.length; index += size) chunks.push(screens.slice(index, index + size))
  return chunks
}

function registryScreens() {
  const source = readFileSync(resolve(frontendDir, 'app/features/reference-review/v49/screen-registry.ts'), 'utf8')
  const targetBlock = source.match(/const targets = \[([\s\S]*?)\] as const/)
  if (!targetBlock) throw new Error('Unable to read V49 targets')
  const targets = [...targetBlock[1].matchAll(/'([^']+)'/g)].map(match => match[1])
  if (targets.length !== 110) throw new Error(`Expected 110 V49 targets; found ${targets.length}`)
  return targets.map((target, index) => {
    const id = index + 1
    const [section, page] = target.split('/')
    return { id, section, page, role: (id >= 72 && id <= 102) || id >= 109 ? 'admin' : 'user' }
  })
}

class DevToolsSession {
  constructor(socket, port, targetId) {
    this.socket = socket
    this.port = port
    this.targetId = targetId
    this.commandId = 0
    this.pending = new Map()
    this.listeners = new Map()
    this.runtimeErrors = []
    socket.addEventListener('message', event => this.onMessage(JSON.parse(event.data)))
    socket.addEventListener('close', () => {
      for (const { reject } of this.pending.values()) reject(new Error('Chrome DevTools connection closed'))
      this.pending.clear()
    })
  }

  onMessage(message) {
    if (message.id && this.pending.has(message.id)) {
      const { resolve: done, reject } = this.pending.get(message.id)
      this.pending.delete(message.id)
      return message.error ? reject(new Error(message.error.message)) : done(message.result)
    }
    if (message.method === 'Runtime.exceptionThrown') this.runtimeErrors.push(message.params.exceptionDetails.text)
    const waiting = this.listeners.get(message.method) || []
    waiting.forEach(done => done(message.params))
    this.listeners.delete(message.method)
  }

  send(method, params = {}) {
    const id = ++this.commandId
    this.socket.send(JSON.stringify({ id, method, params }))
    return withTimeout(
      new Promise((done, reject) => this.pending.set(id, { resolve: done, reject })),
      `Chrome DevTools command ${method}`,
    )
  }

  nextEvent(method) {
    return withTimeout(
      new Promise(done => this.listeners.set(method, [...(this.listeners.get(method) || []), done])),
      `Chrome DevTools event ${method}`,
    )
  }

  async evaluate(expression, awaitPromise = false) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text)
    return result.result.value
  }

  async navigate(url) {
    assertAuditUrl(url)
    const currentUrl = await this.evaluate('location.href')
    if (isSameDocumentNavigation(currentUrl, url)) {
      if (currentUrl !== url) await this.evaluate(`location.href=${JSON.stringify(url)}`)
      await this.settle()
      return
    }
    const loaded = this.nextEvent('Page.loadEventFired')
    await this.send('Page.navigate', { url })
    await loaded
    await this.settle()
  }

  async reload() {
    const loaded = this.nextEvent('Page.loadEventFired')
    await this.send('Page.reload')
    await loaded
    await this.settle()
  }

  async settle() {
    await this.evaluate(`(async()=>{
      if(document.fonts?.ready) await document.fonts.ready;
      const images=[...document.images].filter(image=>!image.complete);
      await Promise.race([
        Promise.all(images.map(image=>new Promise(done=>{image.addEventListener('load',done,{once:true});image.addEventListener('error',done,{once:true})}))),
        new Promise(done=>setTimeout(done,2500))
      ]);
      await new Promise(done=>setTimeout(done,40));
      let style=document.getElementById('v49-visual-freeze');
      if(!style){style=document.createElement('style');style.id='v49-visual-freeze';document.head.append(style)}
      style.textContent=${JSON.stringify(DETERMINISTIC_CSS)};
      window.scrollTo(0,0);
      return true;
    })()`, true)
  }

  async waitForSelector(selector, timeoutMs = 10000) {
    const started = Date.now()
    while (Date.now() - started < timeoutMs) {
      if (await this.evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return
      await sleep(50)
    }
    throw new Error(`Selector ${selector} did not appear within ${timeoutMs}ms`)
  }

  async viewport(viewport) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: 1,
      mobile: viewport.width <= 430,
    })
    await this.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    })
  }

  async screenshot() {
    const result = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    return Buffer.from(result.data, 'base64')
  }

  async structure() {
    return this.evaluate(`(()=>{
      const heading=document.querySelector('main h1,#main h1')?.textContent?.trim()||'';
      const interactive=document.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])').length;
      return {heading,interactive,images:document.images.length,overflow:document.documentElement.scrollWidth>innerWidth+1,width:innerWidth,height:innerHeight};
    })()`)
  }

  async close() {
    try {
      await fetch(`http://127.0.0.1:${this.port}/json/close/${this.targetId}`)
    } finally {
      if (this.socket.readyState < WebSocket.CLOSING) this.socket.close()
    }
  }
}

const sleep = milliseconds => new Promise(done => setTimeout(done, milliseconds))

async function debugPort(profileDir, chrome) {
  const portFile = join(profileDir, 'DevToolsActivePort')
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (existsSync(portFile)) return Number(readFileSync(portFile, 'utf8').split(/\r?\n/)[0])
    if (chrome.exitCode !== null) throw new Error(`Chrome exited before DevTools was ready (${chrome.exitCode})`)
    await sleep(50)
  }
  throw new Error('Timed out waiting for Chrome DevTools')
}

async function createSession(port) {
  const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' }).then(response => response.json())
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((done, reject) => {
    socket.addEventListener('open', done, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  const session = new DevToolsSession(socket, port, target.id)
  await session.send('Page.enable')
  await session.send('Runtime.enable')
  return session
}

function parseOptions(argv) {
  const option = name => {
    const index = argv.indexOf(name)
    return index >= 0 ? argv[index + 1] : undefined
  }
  return {
    mode: option('--mode') || 'baseline',
    liveBase: option('--live') || 'https://socialone-marketplace-mockup.cuppedmonk4.chatgpt.site/',
    localBase: option('--local') || 'http://127.0.0.1:5173',
    output: option('--output') || resolve(frontendDir, 'qa-artifacts/v49-live-visual/baseline.json'),
    screenFilter: option('--screens')?.split(',').map(Number).filter(Number.isInteger),
    viewportFilter: option('--viewports')?.split(',').filter(Boolean),
    themeFilter: option('--themes')?.split(',').filter(Boolean),
    shardSize: Number(option('--shard-size')) || 0,
  }
}

function summarizeResults(results) {
  const mismatches = results.map(result => result.mismatch).sort((a, b) => a - b)
  return {
    minimum: mismatches[0] ?? 0,
    median: mismatches[Math.floor(mismatches.length / 2)] ?? 0,
    mean: mismatches.length ? Number((mismatches.reduce((sum, value) => sum + value, 0) / mismatches.length).toFixed(6)) : 0,
    maximum: mismatches.at(-1) ?? 0,
    pageOverflow: results.filter(result => result.live.overflow || result.local.overflow).length,
  }
}

async function runChildAudit(args, maxAttempts = 2) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...args], { stdio: 'inherit' })
    const exit = await new Promise((done, reject) => {
      child.once('error', reject)
      child.once('exit', (code, signal) => done({ code, signal }))
    })
    if (exit.code === 0) return
    if (attempt < maxAttempts) console.warn(`Visual audit shard failed; retrying (${attempt}/${maxAttempts})`)
    else throw new Error(`Visual audit shard failed with ${exit.signal || `exit code ${exit.code}`}`)
  }
}

async function runShardedAudit(options) {
  const screens = registryScreens()
  const screenShards = chunkScreens(screens, options.shardSize)
  const viewports = options.viewportFilter?.length ? VIEWPORTS.filter(viewport => options.viewportFilter.includes(viewport.name)) : VIEWPORTS
  const themes = options.themeFilter?.length ? THEMES.filter(theme => options.themeFilter.includes(theme)) : THEMES
  const shards = themes.flatMap(theme => viewports.flatMap(viewport => screenShards.map(screenShard => ({ theme, viewport, screens: screenShard }))))
  const artifactDir = dirname(options.output)
  mkdirSync(artifactDir, { recursive: true })
  const reports = []

  for (const [index, shard] of shards.entries()) {
    const shardNumber = String(index + 1).padStart(2, '0')
    const shardOutput = options.output.replace(/\.json$/i, `.shard-${shardNumber}.json`)
    console.log(`Starting visual shard ${index + 1}/${shards.length}: ${shard.theme}/${shard.viewport.name}/screens-${shard.screens[0].id}-${shard.screens.at(-1).id}`)
    const args = [
      '--mode', options.mode,
      '--live', options.liveBase,
      '--local', options.localBase,
      '--screens', shard.screens.map(screen => screen.id).join(','),
      '--viewports', shard.viewport.name,
      '--themes', shard.theme,
      '--output', shardOutput,
    ]
    await runChildAudit(args)
    reports.push(JSON.parse(readFileSync(shardOutput, 'utf8')))
  }

  const results = reports.flatMap(report => report.results)
  const report = {
    schemaVersion: 1,
    mode: options.mode,
    generatedAt: new Date().toISOString(),
    liveBase: options.liveBase,
    localBase: options.localBase,
    screenCount: screens.length,
    viewports: viewports.map(viewport => `${viewport.width}x${viewport.height}`),
    themes,
    caseCount: results.length,
    shardCount: shards.length,
    runtimeErrors: {
      live: reports.flatMap(report => report.runtimeErrors.live),
      local: reports.flatMap(report => report.runtimeErrors.local),
    },
    summary: summarizeResults(results),
    results,
  }
  writeFileSync(options.output, `${JSON.stringify(report, null, 2)}\n`)
  console.log(JSON.stringify({ output: options.output, cases: report.caseCount, shards: report.shardCount, summary: report.summary, runtimeErrors: report.runtimeErrors }, null, 2))
}

function pngPair(liveBuffer, localBuffer) {
  const live = PNG.sync.read(liveBuffer)
  const local = PNG.sync.read(localBuffer)
  if (live.width !== local.width || live.height !== local.height) {
    throw new Error(`Screenshot dimensions differ: ${live.width}x${live.height} vs ${local.width}x${local.height}`)
  }
  const diff = new PNG({ width: live.width, height: live.height })
  const mismatch = pixelMismatchRatio(live.data, local.data, live.width, live.height, diff.data)
  return { mismatch, diff: PNG.sync.write(diff) }
}

async function main() {
  const options = parseOptions(process.argv.slice(2))
  assertAuditUrl(options.liveBase)
  assertAuditUrl(options.localBase)
  if (options.shardSize && !options.screenFilter?.length) {
    await runShardedAudit(options)
    return
  }
  const chromeCandidates = [
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean)
  const chromeBin = chromeCandidates.find(existsSync)
  if (!chromeBin) throw new Error('Chrome/Chromium not found; set CHROME_BIN')

  const profileDir = mkdtempSync(join(tmpdir(), 'socialone-v49-live-audit-'))
  const chrome = spawn(chromeBin, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',
    '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  const chromeDiagnostics = []
  chrome.stderr.setEncoding('utf8')
  chrome.stderr.on('data', chunk => {
    chromeDiagnostics.push(...chunk.trim().split(/\r?\n/).filter(Boolean))
    if (chromeDiagnostics.length > 30) chromeDiagnostics.splice(0, chromeDiagnostics.length - 30)
  })
  chrome.on('exit', (code, signal) => {
    if (code && code !== 0) console.error(JSON.stringify({ chromeExit: { code, signal }, diagnostics: chromeDiagnostics }, null, 2))
  })
  const cleanup = () => {
    if (chrome.exitCode === null) chrome.kill('SIGTERM')
    chrome.stderr.destroy()
    chrome.unref()
    rmSync(profileDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 })
  }
  process.on('exit', cleanup)

  const port = await debugPort(profileDir, chrome)
  const allScreens = registryScreens()
  const screens = options.screenFilter?.length ? allScreens.filter(screen => options.screenFilter.includes(screen.id)) : allScreens
  const viewports = options.viewportFilter?.length ? VIEWPORTS.filter(viewport => options.viewportFilter.includes(viewport.name)) : VIEWPORTS
  const themes = options.themeFilter?.length ? THEMES.filter(theme => options.themeFilter.includes(theme)) : THEMES
  const artifactDir = dirname(options.output)
  mkdirSync(artifactDir, { recursive: true })
  const keep = new Set([
    '1-light-desktop', '4-light-mobile', '25-light-mobile', '29-light-desktop', '29-light-mobile', '31-light-mobile',
    '34-light-mobile', '36-light-desktop', '56-light-tablet', '72-dark-desktop',
    '107-light-mobile', '110-dark-tablet',
  ])
  const results = []
  const runtimeErrors = { live: [], local: [] }

  for (const theme of themes) {
    for (const viewport of viewports) {
      let liveSession
      let localSession
      try {
        liveSession = await createSession(port)
        localSession = await createSession(port)
        await liveSession.viewport(viewport)
        await localSession.viewport(viewport)
        await liveSession.navigate(`${options.liveBase.replace(/\/$/, '')}/?qa=1&previewTheme=${theme}#1`)
        await localSession.navigate(`${options.localBase.replace(/\/$/, '')}/v4/preview/home/overview`)
        await localSession.evaluate(`localStorage.setItem('socialone-preview-dark',${JSON.stringify(theme)})`)
        await localSession.reload()

        for (const [screenIndex, screen] of screens.entries()) {
          if (shouldResetVisualSession(screenIndex)) {
            await liveSession.reload()
            await localSession.reload()
          }
          if (options.mode === 'diagnostic') console.log(`Comparing ${theme}/${viewport.name}/screen-${screen.id}`)
          await liveSession.evaluate(`window.SocialOneMock?.navigate(${screen.id})`)
          await liveSession.settle()
          if (screen.id === 1 || screen.id === 61) {
            await localSession.navigate(`${options.localBase.replace(/\/$/, '')}${localPathFor(screen)}`)
          } else {
            await localSession.evaluate(`history.pushState({},'',${JSON.stringify(localPathFor(screen))});dispatchEvent(new PopStateEvent('popstate'))`)
            await localSession.settle()
          }
          await localSession.waitForSelector('[data-canonical-screen]')

          const [livePng, localPng, liveStructure, localStructure] = await Promise.all([
            liveSession.screenshot(), localSession.screenshot(), liveSession.structure(), localSession.structure(),
          ])
          const comparison = pngPair(livePng, localPng)
          const key = `${screen.id}-${theme}-${viewport.name}`
          const result = {
            key,
            screenId: screen.id,
            role: screen.role,
            theme,
            viewport: viewport.name,
            width: viewport.width,
            height: viewport.height,
            mismatch: Number(comparison.mismatch.toFixed(6)),
            live: liveStructure,
            local: localStructure,
          }
          results.push(result)
          if (keep.has(key)) {
            writeFileSync(join(artifactDir, `${key}-live.png`), livePng)
            writeFileSync(join(artifactDir, `${key}-local.png`), localPng)
            writeFileSync(join(artifactDir, `${key}-diff.png`), comparison.diff)
          }
          if (results.length % 50 === 0) console.log(`Compared ${results.length}/${screens.length * viewports.length * themes.length} visual cases`)
        }
      } finally {
        if (liveSession) runtimeErrors.live.push(...liveSession.runtimeErrors)
        if (localSession) runtimeErrors.local.push(...localSession.runtimeErrors)
        await Promise.allSettled([liveSession?.close(), localSession?.close()])
      }
    }
  }

  const report = {
    schemaVersion: 1,
    mode: options.mode,
    generatedAt: new Date().toISOString(),
    liveBase: options.liveBase,
    localBase: options.localBase,
    screenCount: screens.length,
    viewports: viewports.map(viewport => `${viewport.width}x${viewport.height}`),
    themes,
    caseCount: results.length,
    runtimeErrors,
    summary: summarizeResults(results),
    results,
  }
  writeFileSync(options.output, `${JSON.stringify(report, null, 2)}\n`)
  cleanup()
  console.log(JSON.stringify({ output: options.output, cases: report.caseCount, summary: report.summary, runtimeErrors: report.runtimeErrors }, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
  process.exit(0)
}
