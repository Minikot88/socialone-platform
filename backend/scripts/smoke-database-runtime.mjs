import 'dotenv/config';
import { spawn } from 'node:child_process';
import { randomInt } from 'node:crypto';

const port = Number(process.env.SOCIALONE_SMOKE_PORT ?? randomInt(31_000, 32_000));
const child = spawn(process.execPath, ['dist/main.js'], {
  cwd: process.cwd(),
  env: { ...process.env, HOST: '127.0.0.1', PORT: String(port) },
  stdio: 'ignore',
});

let passed = false;
let childExited = false;
let operationCount = 0;
let pathCount = 0;
child.once('exit', () => { childExited = true; });

try {
  const deadline = Date.now() + Number(process.env.SOCIALONE_SMOKE_TIMEOUT_MS ?? 20_000);
  while (Date.now() < deadline && !childExited) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/v1/health/database`, {
        signal: AbortSignal.timeout(1_000),
      });
      if (response.ok) {
        const payload = await response.json();
        const [providers, swagger] = await Promise.all([
          fetch(`http://127.0.0.1:${port}/v1/admin/providers`, { signal: AbortSignal.timeout(1_000) }),
          fetch(`http://127.0.0.1:${port}/api/v1/docs-json`, { signal: AbortSignal.timeout(1_000) }),
        ]);
        const document = await swagger.json();
        pathCount = Object.keys(document.paths ?? {}).length;
        operationCount = Object.values(document.paths ?? {}).reduce((total, path) => total + Object.keys(path).filter((method) => ['get', 'post', 'put', 'patch', 'delete'].includes(method)).length, 0);
        passed = payload.status === 'ok'
          && payload.service === 'socialone-api'
          && providers.status === 401
          && Boolean(document.paths?.['/v1/admin/providers']);
        break;
      }
    } catch {
      // The NestJS process may still be starting or connecting to the local database.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
} finally {
  if (!childExited) {
    child.kill('SIGTERM');
    await Promise.race([
      new Promise((resolve) => child.once('exit', resolve)),
      new Promise((resolve) => setTimeout(resolve, 5_000)),
    ]);
    if (!childExited) child.kill('SIGKILL');
  }
}

if (!passed) {
  console.error('NestJS database runtime smoke failed; raw process output was suppressed for secret safety.');
  process.exitCode = 1;
} else {
  console.log(`NestJS runtime smoke passed: database health, provider admin route registration and unauthenticated access guard verified; OpenAPI ${operationCount} operations across ${pathCount} paths.`);
}
