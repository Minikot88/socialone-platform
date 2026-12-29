import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';

const frontendPort = 3000;
const backendPort = 8000;

async function checkPort(port, host) {
  await new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(port, host, () => server.close(resolve));
  });
}

let host = '127.0.0.1';
try {
  await checkPort(frontendPort, host);
  await checkPort(backendPort, host);
} catch (error) {
  if (error.code !== 'EADDRINUSE') throw error;
  host = '127.0.0.2';
  await checkPort(frontendPort, host);
  await checkPort(backendPort, host);
}
console.log(`SocialOne dev: http://${host}:${frontendPort} | API http://${host}:${backendPort}`);
const children = [];
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || !child.pid) continue;
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill('SIGTERM');
  }
  process.exitCode = code;
}
function launch(directory, env) {
  const executable = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
  const args = ['--config.verify-deps-before-run=false', 'dev'];
  if (directory === 'frontend') args.push('--host', host, '--port', String(frontendPort));
  const child = spawn(executable, args, {
    cwd: directory, env: { ...process.env, ...env }, stdio: 'inherit',
    shell: process.platform === 'win32', windowsHide: true,
  });
  children.push(child);
  child.on('error', (error) => { console.error(error.message); stop(1); });
  child.on('exit', (code) => { if (!stopping) stop(code || 1); });
}
launch('backend', { NODE_ENV: 'development', DEV_HOST: host, DEV_API_PORT: String(backendPort), DEV_FRONTEND_ORIGIN: `http://${host}:${frontendPort}`, DATABASE_SSL_MODE: 'verify-full', LIVE_PURCHASE_ENABLED: 'false', BYSHOP_LIVE_PURCHASE_ENABLED: 'false', WORKER_SCHEDULED_READS_ENABLED: 'false', WORKER_REXZY_BALANCE_ENABLED: 'false', REXZY_API_ENABLED: 'false' });
launch('frontend', { NODE_ENV: 'development', NUXT_HOST: host, NUXT_PORT: String(frontendPort), DEV_HOST: host, PORT: String(frontendPort), NUXT_PUBLIC_API_BASE_URL: `http://${host}:${backendPort}` });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(0));
