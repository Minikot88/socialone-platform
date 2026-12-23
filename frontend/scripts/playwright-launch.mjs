import { mkdtempSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendRoot = fileURLToPath(new URL('../', import.meta.url))

export async function launchBrowser(browserType, engine, options = {}) {
  const executablePath = process.env[`SOCIALONE_${engine.toUpperCase()}_EXECUTABLE_PATH`]
  if (executablePath) options = { ...options, executablePath }
  if (engine !== 'firefox' || process.platform !== 'darwin') return browserType.launch(options)

  const appDataHome = mkdtempSync(join(resolve(frontendRoot, '../.local-tools'), 'firefox-appdata-'))
  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    if (process.platform === 'darwin') {
      try { execFileSync('chmod', ['-RN', appDataHome], { stdio: 'ignore' }) } catch { /* Best-effort ACL cleanup for this temporary profile only. */ }
    }
    rmSync(appDataHome, { recursive: true, force: true, maxRetries: 12, retryDelay: 100 })
  }

  try {
    const browser = await browserType.launch({
      ...options,
      env: { ...process.env, ...options.env, CFFIXED_USER_HOME: appDataHome },
    })
    browser.once('disconnected', cleanup)
    process.once('exit', cleanup)
    return browser
  } catch (error) {
    cleanup()
    throw error
  }
}
