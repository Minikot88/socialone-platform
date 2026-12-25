import { request as httpsRequest } from 'node:https';
import { SocksProxyAgent } from 'socks-proxy-agent';
import { ProviderReadError, type ProviderReadTransport } from './provider-contracts.js';

const MAX_PROVIDER_RESPONSE_BYTES = 5 * 1024 * 1024;
const ALLOWED_ORIGIN = 'https://rexzy.app';

function validatedProxyUrl(value: string | undefined): URL | undefined {
  if (!value) return undefined;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ProviderReadError('proxy_unavailable');
  }
  if (url.protocol !== 'socks5h:' || url.hostname !== '127.0.0.1' || url.port !== '1080' || url.username || url.password || !['', '/'].includes(url.pathname) || url.search || url.hash) {
    throw new ProviderReadError('proxy_unavailable');
  }
  return url;
}

function toHeaders(headers: Record<string, string | string[] | undefined>): Headers {
  const output = new Headers();
  for (const [name, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) for (const item of value) output.append(name, item);
    else output.set(name, value);
  }
  return output;
}

export function classifyRexzyTransportFailure(error: unknown): ProviderReadError {
  if (error instanceof ProviderReadError) return error;
  if (error instanceof DOMException && error.name === 'TimeoutError') return new ProviderReadError('timeout');
  const candidate = error instanceof Error ? error as NodeJS.ErrnoException : undefined;
  const code = candidate?.code ?? '';
  const message = candidate?.message ?? '';
  if (/CERT|TLS|SSL/u.test(code) || /certificate|tls|ssl/u.test(candidate?.name ?? '')) return new ProviderReadError('tls_failure');
  if (/Socks/u.test(candidate?.name ?? '') || ['ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH'].includes(code) || /ECONNREFUSED 127\.0\.0\.1:1080/u.test(message)) return new ProviderReadError('proxy_unavailable');
  return new ProviderReadError('network_failure');
}

/** A Rexzy-only transport. It never retries directly and never follows redirects. */
export function createRexzyTransport(proxyValue: string | undefined): ProviderReadTransport {
  const proxyUrl = validatedProxyUrl(proxyValue);
  if (!proxyUrl) return async () => { throw new ProviderReadError('proxy_unavailable'); };

  return async (url, init) => {
    if (url.protocol !== 'https:' || url.origin !== ALLOWED_ORIGIN || url.username || url.password || !url.pathname.startsWith('/api/v1/')) {
      throw new ProviderReadError('invalid_response');
    }
    if (init.method !== 'GET' || init.redirect !== 'error') throw new ProviderReadError('invalid_response');

    const agent = new SocksProxyAgent(proxyUrl);
    const signal = init.signal ?? undefined;
    if (signal?.aborted) {
      agent.destroy();
      throw signal.reason instanceof Error ? signal.reason : new ProviderReadError('timeout');
    }

    return new Promise<Response>((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        signal?.removeEventListener('abort', onAbort);
        agent.destroy();
      };
      const finishReject = (error: unknown) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(classifyRexzyTransportFailure(error));
      };
      const req = httpsRequest(url, {
        method: 'GET',
        headers: Object.fromEntries(new Headers(init.headers).entries()),
        agent,
        rejectUnauthorized: true,
        servername: url.hostname,
        maxHeaderSize: 16 * 1024,
      }, (res) => {
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        res.on('data', (chunk: Buffer | string) => {
          const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          totalBytes += bytes.length;
          if (totalBytes > MAX_PROVIDER_RESPONSE_BYTES) {
            req.destroy();
            finishReject(new ProviderReadError('invalid_response'));
            return;
          }
          chunks.push(bytes);
        });
        res.on('error', finishReject);
        res.on('end', () => {
          if (settled) return;
          settled = true;
          cleanup();
          const headers = toHeaders(res.headers);
          const body = Buffer.concat(chunks);
          resolve(new Response(body.length ? body : null, { status: res.statusCode ?? 502, statusText: res.statusMessage, headers }));
        });
      });
      const onAbort = () => {
        req.destroy();
        finishReject(signal?.reason instanceof Error ? signal.reason : new ProviderReadError('timeout'));
      };
      req.on('error', finishReject);
      signal?.addEventListener('abort', onAbort, { once: true });
      req.end();
    });
  };
}
