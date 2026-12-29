import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const [revision, ...testArguments] = process.argv.slice(2);
if (!/^[a-f0-9]{40}$/.test(revision ?? '')) throw new Error('Provide the 40-character revision of an isolated Windows build.');

const fixtureOrigin = 'http://127.0.0.1:55950';
const frontendPort = 55951;
const accountCookie = 'matrix-owner-'.padEnd(43, 'a');
const entry = resolve('.local-tools/phase09-owner-runtime', revision, 'frontend/server/index.mjs');
const env = Object.fromEntries(['SystemRoot', 'WINDIR', 'PATH', 'TEMP', 'TMP', 'LOCALAPPDATA', 'APPDATA', 'USERPROFILE']
  .filter(name => process.env[name]).map(name => [name, process.env[name]]));
const customer = {
  id: '36373737-3637-4637-8637-363737373637',
  username_normalized: 'fixture-customer',
  email_normalized: `${'fixture'.repeat(9)}@${'account'.repeat(8)}.example.test`,
  email_verified_at: '2026-12-01T00:00:00.000Z',
  created_at: '2026-12-01T00:00:00.000Z',
  status: 'active',
  fromIdentityUserProfilesUserId: { display_name: 'บัญชีตัวอย่างสำหรับการตรวจหน้าจอ', phone_e164: '+66123456789' },
  fromIdentityUserPreferencesUserId: { locale: 'th-TH', theme: 'system', timezone: 'Asia/Bangkok' },
};

const fixture = createServer((incoming, outgoing) => {
  const path = new URL(incoming.url, fixtureOrigin).pathname;
  if (path === '/v1' || path.startsWith('/v1/')) {
    const ownsAccount = (incoming.headers.cookie ?? '').split(';').map(cookie => cookie.trim()).includes(`session=${accountCookie}`);
    const status = incoming.method !== 'GET' ? 405 : path === '/v1/users/me' && ownsAccount ? 200 : 401;
    outgoing.writeHead(status, { 'Content-Type': 'application/json; charset=UTF-8', 'Cache-Control': 'private, no-store' });
    outgoing.end(JSON.stringify(status === 200 ? customer : {}));
    return;
  }
  const upstream = request({ hostname: '127.0.0.1', port: frontendPort, path: incoming.url,
    method: incoming.method, headers: incoming.headers }, response => {
    outgoing.writeHead(response.statusCode, response.headers);
    response.pipe(outgoing);
  });
  upstream.on('error', () => { if (!outgoing.headersSent) outgoing.writeHead(502); outgoing.end(); });
  incoming.pipe(upstream);
});

fixture.listen(55950, '127.0.0.1');
await once(fixture, 'listening');
const frontend = spawn(process.execPath, [entry], {
  env: { ...env, HOST: '127.0.0.1', PORT: String(frontendPort), NUXT_PUBLIC_API_BASE_URL: fixtureOrigin },
  windowsHide: true, stdio: 'ignore',
});
const stopped = once(frontend, 'exit');

try {
  let ready = false;
  const end = Date.now() + 15_000;
  while (Date.now() < end && frontend.exitCode === null) {
    const response = await fetch(`${fixtureOrigin}/auth/login`, { signal: AbortSignal.timeout(1_000) }).catch(() => null);
    if (response) {
      ready = response.ok;
      await response.body?.cancel();
    }
    if (ready) break;
    await delay(150);
  }
  if (!ready) throw new Error('Isolated Nuxt build did not start on 55951.');

  const test = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', '--config',
    'tests/e2e/v49-populated.config.ts', ...testArguments], {
    env: { ...env, SOCIALONE_PHASE09_POPULATED_MATRIX: '1',
      PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH ?? resolve('.local-tools/ms-playwright') },
    windowsHide: true, stdio: 'inherit',
  });
  const [code] = await once(test, 'exit');
  process.exitCode = code ?? 1;
} finally {
  if (frontend.exitCode === null) frontend.kill();
  await stopped;
  fixture.closeAllConnections();
  await new Promise(done => fixture.close(done));
}
