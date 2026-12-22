import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const baseUrl = process.argv.slice(2).find(value => /^https?:\/\//.test(value)) || 'http://127.0.0.1:5173/v4/preview/v49'
const chromeCandidates = [
  process.env.CHROME_BIN,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)
const chromeBin = chromeCandidates.find(existsSync)
if (!chromeBin) throw new Error('Chrome/Chromium not found; set CHROME_BIN')

const viewports = [
  [320, 720], [360, 800], [390, 844], [430, 932], [640, 900], [641, 900], [768, 1024],
  [820, 1024], [844, 390], [960, 720], [961, 720], [1024, 768], [1180, 820], [1181, 820],
  [1440, 900], [1920, 1080], [2560, 1440],
]
const themes = ['light', 'dark']
const profileDir = mkdtempSync(join(tmpdir(), 'socialone-v49-chrome-'))
const artifactDir = new URL('../qa-artifacts/v49-frontend-refinement-20261222/', import.meta.url)
mkdirSync(artifactDir, { recursive: true })

const chrome = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',
  '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] })
let cleanedUp = false
function cleanup() {
  if (cleanedUp) return
  cleanedUp = true
  if (chrome.exitCode === null) chrome.kill('SIGTERM')
  rmSync(profileDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 })
}
process.on('exit', cleanup)

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
async function readDebugPort() {
  const portFile = join(profileDir, 'DevToolsActivePort')
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (existsSync(portFile)) return Number(readFileSync(portFile, 'utf8').split(/\r?\n/)[0])
    if (chrome.exitCode !== null) throw new Error(`Chrome exited before DevTools was ready (${chrome.exitCode})`)
    await sleep(50)
  }
  throw new Error('Timed out waiting for Chrome DevTools')
}

const port = await readDebugPort()
const target = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' }).then(response => response.json())
const socket = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }) })

let commandId = 0
const pending = new Map()
const listeners = new Map()
const runtimeErrors = []
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data)
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    return message.error ? reject(new Error(message.error.message)) : resolve(message.result)
  }
  if (message.method === 'Runtime.exceptionThrown') runtimeErrors.push(message.params.exceptionDetails.text)
  for (const resolve of listeners.get(message.method) || []) resolve(message.params)
  listeners.delete(message.method)
})
socket.addEventListener('close', () => {
  for (const { reject } of pending.values()) reject(new Error('Chrome DevTools connection closed'))
  pending.clear()
})

function send(method, params = {}) {
  const id = ++commandId
  socket.send(JSON.stringify({ id, method, params }))
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
}
function nextEvent(method) {
  return new Promise(resolve => listeners.set(method, [...(listeners.get(method) || []), resolve]))
}
async function navigate(url) {
  const loaded = nextEvent('Page.loadEventFired')
  await send('Page.navigate', { url })
  await loaded
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const ready = await evaluate("document.readyState === 'complete' && !!document.querySelector('main')")
    if (ready) return
    await sleep(20)
  }
  throw new Error(`Application did not render: ${url}`)
}
async function evaluate(expression, awaitPromise = false) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true })
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text)
  return result.result.value
}

await send('Page.enable')
await send('Runtime.enable')
await navigate(baseUrl)
const indexCount = await evaluate("document.querySelectorAll('.v49-review__grid > li').length")
if (indexCount !== 110) throw new Error(`UI Review expected 110 links; found ${indexCount}`)

const failures = []
const actionResults = []
const actionFailures = []
let cases = 0
const routeBase = new URL(baseUrl)
const routePrefix = routeBase.pathname.replace(/\/$/, '')

for (const theme of themes) {
  await evaluate(`localStorage.setItem('socialone-preview-dark', ${JSON.stringify(theme)})`)
  for (const [width, height] of viewports) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 430 })
    for (let id = 1; id <= 110; id += 1) {
      if (id === 1 || id === 61) await navigate(`${baseUrl}/${id}`)
      const check = await evaluate(`(async () => {
        if (${id} !== 1 && ${id} !== 61) {
          history.pushState({}, '', ${JSON.stringify(routePrefix)} + '/${id}');
          dispatchEvent(new PopStateEvent('popstate'));
          for (let attempt = 0; attempt < 20; attempt += 1) {
            await new Promise(resolve => setTimeout(resolve, 0));
            if (document.querySelector('[data-canonical-screen]')?.getAttribute('data-canonical-screen') === '${id}') break;
          }
        }
        const root = document.querySelector('[data-canonical-screen]');
        const h1 = root?.querySelector('h1');
        const interactive = root?.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])').length || 0;
        return {
          canonical: root?.getAttribute('data-canonical-screen') || '',
          theme: root?.getAttribute('data-v49-theme') || '',
          heading: h1?.textContent?.trim() || '',
          interactive,
          viewportWidth: innerWidth,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      })()`, true)
      cases += 1
      if (cases % 500 === 0) console.log(`Checked ${cases}/3740 cases`)
      if (check.canonical !== String(id) || check.theme !== theme || !check.heading || check.interactive < 1 || check.overflow || check.viewportWidth !== width) {
        failures.push({ id, theme, width, height, ...check })
      }
    }
  }
}

async function runAction(name, screenId, expression) {
  try {
    await navigate(screenId ? `${baseUrl}/${screenId}` : baseUrl)
    const detail = await evaluate(expression, true)
    const result = { name, ok: !!detail?.ok, detail }
    actionResults.push(result)
    if (!result.ok) actionFailures.push(result)
  } catch (error) {
    const result = { name, ok: false, detail: { error: error instanceof Error ? error.message : String(error) } }
    actionResults.push(result)
    actionFailures.push(result)
  }
}

await evaluate("localStorage.setItem('socialone-preview-dark', 'light')")
await runAction('theme toggle and persistence', 1, `(async () => {
  document.querySelector('[data-action="toggle-theme"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  return { ok: document.querySelector('[data-v49-theme]')?.getAttribute('data-v49-theme') === 'dark' && localStorage.getItem('socialone-preview-dark') === 'dark' };
})()`)
await runAction('mobile validation and pending order', 107, `(async () => {
  document.querySelector('[data-action="buy-now"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  const invalid = document.querySelector('[role="alert"]')?.textContent?.includes('10 หลัก') || false;
  const input = document.querySelector('input[type="tel"]');
  if (input) { input.value = '0812345678'; input.dispatchEvent(new Event('input', { bubbles: true })); }
  document.querySelector('[data-action="buy-now"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  const status = document.querySelector('[role="status"]')?.textContent || '';
  return { ok: invalid && status.includes('รอดำเนินการ') && status.includes('ยังไม่มีรหัส'), invalid, status };
})()`)
await runAction('game UID validation and add to cart', 7, `(async () => {
  const form = document.querySelector('.v49-workflow form');
  form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await new Promise(resolve => setTimeout(resolve, 0));
  const invalid = document.querySelector('[role="alert"]')?.textContent?.includes('UID') || false;
  const input = document.querySelector('input[name="uid"]');
  if (input) { input.value = 'PLAYER-1024'; input.dispatchEvent(new Event('input', { bubbles: true })); }
  form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await new Promise(resolve => setTimeout(resolve, 0));
  const status = document.querySelector('[role="status"]')?.textContent || '';
  return { ok: invalid && status.includes('ตะกร้า'), invalid, status };
})()`)
await runAction('social request duplicate prevention', 16, `(async () => {
  const textarea = document.querySelector('textarea');
  if (textarea) { textarea.value = 'https://example.test/content'; textarea.dispatchEvent(new Event('input', { bubbles: true })); }
  const form = document.querySelector('.v49-workflow form');
  form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await new Promise(resolve => setTimeout(resolve, 0));
  const first = document.querySelector('[role="status"]')?.textContent || '';
  const button = form?.querySelector('button');
  form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await new Promise(resolve => setTimeout(resolve, 0));
  const second = document.querySelector('[role="status"]')?.textContent || '';
  return { ok: first.includes('หักเครดิตครั้งเดียว') && first === second && !!button?.disabled, first, second, disabled: !!button?.disabled };
})()`)
await runAction('support attachment ticket', 64, `(async () => {
  const subject = document.querySelector('input[name="subject"]');
  const detail = document.querySelector('textarea[name="detail"]');
  if (subject) { subject.value = 'ตรวจคำสั่งซื้อ'; subject.dispatchEvent(new Event('input', { bubbles: true })); }
  if (detail) { detail.value = 'รายละเอียดจาก Browser QA'; detail.dispatchEvent(new Event('input', { bubbles: true })); }
  const fileInput = document.querySelector('input[type="file"]');
  if (fileInput) {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['proof'], 'browser-proof.png', { type: 'image/png' }));
    Object.defineProperty(fileInput, 'files', { value: transfer.files, configurable: true });
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
  }
  document.querySelector('.v49-user-panel form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await new Promise(resolve => setTimeout(resolve, 0));
  const status = document.querySelector('[role="status"]')?.textContent || '';
  return { ok: status.includes('แนบแล้ว') && status.includes('browser-proof.png'), status };
})()`)
await runAction('admin add publish edit delete', 110, `(async () => {
  document.querySelector('[data-action="add-record"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  const input = document.querySelector('input[name="record-name"]');
  if (input) { input.value = 'Browser QA record'; input.dispatchEvent(new Event('input', { bubbles: true })); }
  document.querySelector('[data-admin-form]')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await new Promise(resolve => setTimeout(resolve, 0));
  const row = document.querySelector('[data-record="V49-NEW-1"]');
  row?.querySelector('[data-action="publish-record"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  const published = row?.textContent?.includes('เผยแพร่') || false;
  window.confirm = () => true;
  row?.querySelector('[data-action="delete-record"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  const deleted = !document.querySelector('[data-record="V49-NEW-1"]');
  return { ok: !!row && published && deleted, created: !!row, published, deleted };
})()`)
await runAction('offline retry', 105, `(async () => {
  document.querySelector('[data-action="retry-status"]')?.click();
  await new Promise(resolve => setTimeout(resolve, 0));
  const status = document.querySelector('[role="status"]')?.textContent || '';
  return { ok: status.includes('ลองเชื่อมต่อแล้ว'), status };
})()`)
await runAction('invalid canonical route fails closed', 111, `Promise.resolve((() => {
  const alert = document.querySelector('[role="alert"]')?.textContent || '';
  return { ok: alert.includes('ไม่พบหน้าจอ'), alert };
})())`)
await runAction('admin review filter', null, `(async () => {
  const select = document.querySelector('.v49-review__filters select');
  if (select) { select.value = 'admin'; select.dispatchEvent(new Event('change', { bubbles: true })); }
  await new Promise(resolve => setTimeout(resolve, 0));
  const count = document.querySelectorAll('.v49-review__grid > li').length;
  return { ok: count === 33, count };
})()`)

await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
const reducedMotion = await evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")

const screenshots = [
  { id: 1, theme: 'light', width: 1440, height: 900 },
  { id: 107, theme: 'light', width: 390, height: 844 },
  { id: 110, theme: 'dark', width: 820, height: 1024 },
]
for (const shot of screenshots) {
  await send('Emulation.setDeviceMetricsOverride', { width: shot.width, height: shot.height, deviceScaleFactor: 1, mobile: shot.width <= 430 })
  await evaluate(`localStorage.setItem('socialone-preview-dark', ${JSON.stringify(shot.theme)})`)
  await navigate(`${baseUrl}/${shot.id}`)
  const capture = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
  const name = `v49-screen-${shot.id}-${shot.theme}-${shot.width}x${shot.height}.png`
  writeFileSync(new URL(name, artifactDir), Buffer.from(capture.data, 'base64'))
}

const report = {
  generatedAt: new Date().toISOString(),
  baseUrl,
  chrome: chromeBin,
  canonicalRoutes: 110,
  viewports: viewports.map(([width, height]) => `${width}x${height}`),
  themes,
  cases,
  indexCount,
  reducedMotion,
  runtimeErrors,
  failures,
  actionResults,
  actionFailures,
  screenshots: screenshots.map(shot => `v49-screen-${shot.id}-${shot.theme}-${shot.width}x${shot.height}.png`),
}
writeFileSync(new URL('v49-browser-qa.json', artifactDir), `${JSON.stringify(report, null, 2)}\n`)

socket.close()
cleanup()

console.log(JSON.stringify({ cases, failures: failures.length, actionChecks: actionResults.length, actionFailures: actionFailures.length, runtimeErrors: runtimeErrors.length, indexCount, reducedMotion }, null, 2))
if (failures.length || actionFailures.length || runtimeErrors.length || !reducedMotion) process.exitCode = 1
