import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const nuxtCli = fileURLToPath(new URL('../node_modules/nuxt/bin/nuxt.mjs', import.meta.url))
const project = fileURLToPath(new URL('..', import.meta.url))
const outputServer = fileURLToPath(new URL('../.output/server/index.mjs', import.meta.url))
let child
let shuttingDown = false

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    shuttingDown = true
    child?.kill(signal)
  })
}

child = spawn(process.execPath, [nuxtCli, 'build'], {
  cwd: project,
  env: { ...process.env, VITE_LOCAL_FRONTEND: '1' },
  stdio: 'inherit',
})
child.on('exit', (code, signal) => {
  if (shuttingDown) return process.exitCode = 0
  if (signal || code !== 0) return process.exitCode = code ?? 1
  child = spawn(process.execPath, [outputServer], {
    cwd: project,
    env: { ...process.env, HOST: '127.0.0.1', PORT: process.env.PORT || '5176' },
    stdio: 'inherit',
  })
  child.on('exit', (serverCode, serverSignal) => {
    if (serverSignal && !shuttingDown) process.exitCode = 1
    else if (!shuttingDown) process.exitCode = serverCode ?? 1
  })
})
