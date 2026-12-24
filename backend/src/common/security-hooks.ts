import { createHash, timingSafeEqual } from 'node:crypto';
type RequestContext = { url: string; ip: string; method: string; headers: Record<string, string | string[] | undefined>; requestId?: string; correlationId?: string };
type ReplyContext = { code: (status: number) => { send: (body: unknown) => Promise<void> } };

const windows = new Map<string, { startedAt: number; count: number }>();
const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function readCookie(header: string | undefined, name: string): string | undefined {
  return header?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
}

function equalToken(left: string, right: string): boolean {
  const a = createHash('sha256').update(left).digest();
  const b = createHash('sha256').update(right).digest();
  return timingSafeEqual(a, b);
}

export function installRequestSecurityHooks(server: unknown, origin: string, maxRequests: number, windowMs: number): void {
  const addHook = (server as { addHook: unknown }).addHook as (event: string, handler: (...args: never[]) => unknown) => void;
  addHook.call(server, 'onRequest', async (request: RequestContext, reply: ReplyContext) => {
    if (request.url.startsWith('/v1/health')) return;
    const now = Date.now();
    const key = request.ip;
    let window = windows.get(key);
    if (!window || now - window.startedAt >= windowMs) {
      window = { startedAt: now, count: 0 };
      windows.set(key, window);
    }
    window.count += 1;
    if (window.count > maxRequests) {
      await reply.code(429).send({ error: { code: 'RATE_LIMITED', message: 'Too many requests' }, requestId: request.requestId, correlationId: request.correlationId });
      return;
    }

    if (!unsafeMethods.has(request.method)) return;
    const suppliedOrigin = request.headers.origin;
    if (suppliedOrigin && suppliedOrigin !== origin) {
      await reply.code(403).send({ error: { code: 'CSRF_ORIGIN_REJECTED', message: 'Request origin rejected' }, requestId: request.requestId, correlationId: request.correlationId });
      return;
    }
    const cookieHeader = request.headers.cookie;
    if (typeof cookieHeader === 'string' && cookieHeader.includes('session=')) {
      const cookieToken = readCookie(cookieHeader, 'csrf_token');
      const headerToken = request.headers['x-csrf-token'];
      if (!cookieToken || typeof headerToken !== 'string' || !equalToken(cookieToken, headerToken)) {
        await reply.code(403).send({ error: { code: 'CSRF_TOKEN_REQUIRED', message: 'CSRF token required' }, requestId: request.requestId, correlationId: request.correlationId });
      }
    }
  });

  const cleanup = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, value] of windows) if (value.startedAt < cutoff) windows.delete(key);
  }, windowMs);
  cleanup.unref();
  addHook.call(server, 'onClose', async () => clearInterval(cleanup));
}
