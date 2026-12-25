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
let publicRouteCount = 0;
let protectedRouteCount = 0;
let healthStatus = 'unavailable';
let providerStatus = 'not_checked';
let openApiStatus = 'not_checked';
let healthPayloadStatus = 'not_checked';
let healthService = 'not_checked';
let providerOpenApiPath = false;
const routeFailures = [];
async function routeStatus(path) {
  try {
    const route = await fetch(`http://127.0.0.1:${port}${path}`, { signal: AbortSignal.timeout(8_000) });
    return route.status;
  } catch {
    return 'timeout';
  }
}
child.once('exit', () => { childExited = true; });

try {
  const deadline = Date.now() + Number(process.env.SOCIALONE_SMOKE_TIMEOUT_MS ?? 20_000);
  while (Date.now() < deadline && !childExited) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/v1/health/database`, {
        signal: AbortSignal.timeout(1_000),
      });
      healthStatus = String(response.status);
      if (response.ok) {
        const payload = await response.json();
        healthPayloadStatus = String(payload.status ?? 'missing');
        healthService = String(payload.service ?? 'missing');
        const [providers, swagger] = await Promise.all([
          fetch(`http://127.0.0.1:${port}/v1/admin/providers`, { signal: AbortSignal.timeout(1_000) }),
          fetch(`http://127.0.0.1:${port}/api/v1/docs-json`, { signal: AbortSignal.timeout(1_000) }),
        ]);
        const document = await swagger.json();
        providerStatus = String(providers.status);
        openApiStatus = String(swagger.status);
        providerOpenApiPath = Boolean(document.paths?.['/v1/admin/providers']);
        pathCount = Object.keys(document.paths ?? {}).length;
        operationCount = Object.values(document.paths ?? {}).reduce((total, path) => total + Object.keys(path).filter((method) => ['get', 'post', 'put', 'patch', 'delete'].includes(method)).length, 0);
        const publicRoutes = [
          '/v1/catalog/markets', '/v1/catalog/products', '/v1/games', '/v1/games/categories',
          '/v1/social/platforms', '/v1/social/categories', '/v1/social/services',
          '/v1/digital/memberships', '/v1/digital/memberships/brands', '/v1/digital/mobile/networks',
          '/v1/digital/mobile/products', '/v1/digital/prepaid/brands', '/v1/digital/prepaid/categories',
          '/v1/digital/prepaid/cards', '/v1/marketplace/listings', '/v1/marketplace/gear',
          '/v1/content/activities', '/v1/content/promotions', '/v1/master-data/countries',
        ];
        const protectedRoutes = [
          '/v1/admin/providers', '/v1/catalog/admin/products', '/v1/games/admin',
          '/v1/social/admin/services', '/v1/digital/admin/membership/products',
          '/v1/finance/admin/wallets', '/v1/commerce/admin/orders', '/v1/support/admin/tickets',
          '/v1/support/ticket-categories', '/v1/reports/admin/orders', '/v1/notifications/admin/templates', '/v1/admin/users',
          '/v1/finance/payment-methods', '/v1/finance/payment-readiness',
        ];
        for (const path of publicRoutes) {
          const status = await routeStatus(path);
          if (status === 200) publicRouteCount += 1;
          else routeFailures.push(`${path}:${status}`);
        }
        for (const path of protectedRoutes) {
          const status = await routeStatus(path);
          if (status === 401) protectedRouteCount += 1;
          else routeFailures.push(`${path}:${status}`);
        }
        passed = payload.status === 'ok'
          && payload.service === 'socialone-api'
          && providers.status === 401
          && providerOpenApiPath
          && publicRouteCount === publicRoutes.length
          && protectedRouteCount === protectedRoutes.length;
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
  console.error(`NestJS database runtime smoke failed; raw process output was suppressed for secret safety. Health=${healthStatus}/${healthPayloadStatus}/${healthService}, provider=${providerStatus}, OpenAPI=${openApiStatus}, providerSpec=${providerOpenApiPath}, public=${publicRouteCount}, protected=${protectedRouteCount}.${routeFailures.length ? ` Route checks: ${routeFailures.join(', ')}.` : ''}`);
  process.exitCode = 1;
} else {
  console.log(`NestJS runtime smoke passed: database health, ${publicRouteCount} public routes, ${protectedRouteCount} protected routes and OpenAPI verified; ${operationCount} operations across ${pathCount} paths.`);
}
