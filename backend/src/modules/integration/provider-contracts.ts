export type CatalogProviderCode = 'rexzy' | 'ads4u';
export type ReadProviderSystem = 'game-topup' | 'mobile-topup' | 'cash-card';
export type ProviderReadTransport = (url: URL, init: RequestInit) => Promise<Response>;

export const PROVIDER_ROUTING = {
  gameTopup: 'rexzy',
  mobileTopup: 'rexzy',
  cashCards: 'rexzy',
  slipReadiness: 'rexzy',
  socialServices: 'ads4u',
} as const;

export const LEGACY_PROVIDER_POLICY = {
  '24term': { status: 'inactive', fallback: false },
  '24social': { status: 'inactive', fallback: false },
} as const;

export class ProviderReadError extends Error {
  constructor(readonly code: 'disabled' | 'credential_missing' | 'commercial_use_unapproved' | 'timeout' | 'http_error' | 'invalid_response') {
    super('Provider read request unavailable');
    this.name = 'ProviderReadError';
  }
}

export async function providerJson<T>(request: ProviderReadTransport, url: URL, init: RequestInit, parse: (value: unknown) => T): Promise<T> {
  try {
    const response = await request(url, { ...init, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new ProviderReadError('http_error');
    const body: unknown = await response.json();
    try { return parse(body); } catch { throw new ProviderReadError('invalid_response'); }
  } catch (error) {
    if (error instanceof ProviderReadError) throw error;
    if (error instanceof DOMException && error.name === 'TimeoutError') throw new ProviderReadError('timeout');
    throw new ProviderReadError('http_error');
  }
}
