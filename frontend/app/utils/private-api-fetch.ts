const sessionToken = /^[A-Za-z0-9_-]{43}$/u;
const noncanonicalPath = /\/\/|%(?:2f|5c|25)/iu;

function absoluteUrl(value: string) {
  try { return new URL(value); } catch { return null; }
}

export function assertServerApiRead(path: string, init: RequestInit) {
  const [pathname = ''] = path.split(/[?#]/u, 1);
  if (init.method !== 'GET' || !/^\/?v1\//u.test(pathname) || pathname.includes('\\')) {
    throw new TypeError('Server API read is unavailable');
  }
}

export function createServerApiFetcher(
  baseUrl: string,
  session: string | null | undefined,
  markPrivate: () => void,
  fetcher: typeof fetch = fetch,
): typeof fetch {
  const backend = absoluteUrl(baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  const localHosts = new Set(['127.0.0.1', '127.0.0.2']);
  const trusted = backend && !backend.username && !backend.password && !backend.search && !backend.hash &&
    (backend.protocol === 'https:' || (backend.protocol === 'http:' && localHosts.has(backend.hostname)));

  return async (input, init) => {
    const endpoint = absoluteUrl(input instanceof Request ? input.url : input.toString());
    const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
    if (!trusted || !endpoint || endpoint.origin !== backend.origin || endpoint.username || endpoint.password ||
        endpoint.hash || method !== 'GET' || !endpoint.pathname.startsWith(`${backend.pathname}v1/`) ||
        noncanonicalPath.test(endpoint.pathname)) {
      throw new TypeError('Server API read is unavailable');
    }
    const headers = new Headers({ accept: 'application/json' });
    if (typeof session === 'string' && sessionToken.test(session)) {
      headers.set('cookie', `session=${session}`);
      markPrivate();
    }
    return fetcher(endpoint, { method: 'GET', headers, credentials: 'include', redirect: 'error', cache: 'no-store', signal: init?.signal });
  };
}
