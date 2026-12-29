import { setTimeout as delay } from 'node:timers/promises';

export type CatalogProviderCode = 'rexzy' | 'ads4u' | 'byshop';
export type ReadProviderSystem = 'game-topup' | 'mobile-topup' | 'cash-card';
export type ProviderReadTransport = (url: URL, init: RequestInit) => Promise<Response>;

export const PROVIDER_ROUTING = {
  gameTopup: 'rexzy',
  mobileTopup: 'rexzy',
  cashCards: 'rexzy',
  slipReadiness: 'rexzy',
  socialServices: 'ads4u',
  digitalMemberships: 'byshop',
} as const;

export const BYSHOP_ENDPOINT_CONTRACTS = [
  { method: 'POST', path: '/money', mode: 'LIVE_READ' },
  { method: 'GET', path: '/product', mode: 'LIVE_READ' },
  { method: 'POST', path: '/history', mode: 'RESTRICTED_READ' },
  { method: 'POST', path: '/buy', mode: 'TRANSACTION_DISABLED' },
  { method: 'POST', path: '/report_fix', mode: 'TRANSACTION_DISABLED' },
  { method: 'POST', path: 'https://app.byshop.me/?api', mode: 'TRANSACTION_DISABLED' },
] as const;

export const LEGACY_PROVIDER_POLICY = {
  '24term': { status: 'inactive', fallback: false },
  '24social': { status: 'inactive', fallback: false },
} as const;

export const REXZY_ENDPOINT_CONTRACTS = [
  { method: 'GET', path: '/slip/balance', scope: 'slip:read', mode: 'LIVE_READ' },
  { method: 'GET', path: '/slip/history', scope: 'slip:read', mode: 'RESTRICTED_READ' },
  { method: 'GET', path: '/slip/history/{id}', scope: 'slip:read', mode: 'RESTRICTED_READ' },
  { method: 'POST', path: '/slip/verify/base64', scope: 'slip:verify', mode: 'TRANSACTION_DISABLED' },
  { method: 'POST', path: '/slip/verify/payload', scope: 'slip:verify', mode: 'TRANSACTION_DISABLED' },
  { method: 'POST', path: '/slip/verify/image', scope: 'slip:verify', mode: 'TRANSACTION_DISABLED' },
  ...(['game-topup', 'mobile-topup', 'cash-card'] as const).flatMap((system) => [
    { method: 'GET', path: `/${system}/balance`, scope: `${system.replace('-', '_')}:read`, mode: 'LIVE_READ' },
    { method: 'GET', path: `/${system}/products`, scope: `${system.replace('-', '_')}:read`, mode: system === 'cash-card' ? 'LIVE_READ_INTERNAL' : 'LIVE_READ' },
    { method: 'GET', path: `/${system}/products/{company_id}`, scope: `${system.replace('-', '_')}:read`, mode: system === 'cash-card' ? 'LIVE_READ_INTERNAL' : 'LIVE_READ' },
    { method: 'GET', path: `/${system}/orders`, scope: `${system.replace('-', '_')}:read`, mode: 'RESTRICTED_READ' },
    { method: 'GET', path: `/${system}/orders/{order_id}`, scope: `${system.replace('-', '_')}:read`, mode: 'RESTRICTED_READ' },
    { method: 'POST', path: `/${system}/orders`, scope: `${system.replace('-', '_')}:order`, mode: 'TRANSACTION_DISABLED' },
  ]),
] as const;

export const ADS4U_OPERATION_CONTRACTS = [
  { action: 'services', mode: 'LIVE_READ_CATALOG_PERMISSION_REQUIRED' },
  { action: 'balance', mode: 'LIVE_READ' },
  { action: 'add', mode: 'TRANSACTION_DISABLED' },
  { action: 'status:single', mode: 'RESTRICTED_READ' },
  { action: 'status:multiple', mode: 'RESTRICTED_READ' },
  { action: 'refill:single', mode: 'TRANSACTION_DISABLED' },
  { action: 'refill:multiple', mode: 'TRANSACTION_DISABLED' },
  { action: 'refill_status:single', mode: 'RESTRICTED_READ' },
  { action: 'refill_status:multiple', mode: 'RESTRICTED_READ' },
  { action: 'cancel', mode: 'TRANSACTION_DISABLED' },
] as const;

export const PROVIDER_READ_ERROR_CODES = [
  'disabled', 'credential_missing', 'credential_invalid', 'commercial_use_unapproved',
  'restricted_read_disabled', 'ip_not_set', 'ip_not_allowed', 'insufficient_scope',
  'timeout', 'rate_limited', 'upstream_unavailable', 'http_error', 'invalid_response',
  'proxy_unavailable', 'tls_failure', 'network_failure',
] as const;

export type ProviderReadErrorCode = typeof PROVIDER_READ_ERROR_CODES[number];

export class ProviderReadError extends Error {
  constructor(readonly code: ProviderReadErrorCode, readonly requestId?: string, readonly retryAfterSeconds?: number) {
    super('Provider read request unavailable');
    this.name = 'ProviderReadError';
  }
}

const exactDecimalKeys = new Set(['amount', 'balance', 'fee_per_slip', 'max', 'min', 'money', 'price', 'rate']);

function parseProviderJson(text: string): unknown {
  return JSON.parse(text, function preserveExactDecimalTokens(key: string, value: unknown, context?: { source?: string }) {
    if (typeof value === 'number' && exactDecimalKeys.has(key)) return context?.source ?? String(value);
    return value;
  });
}

function retryAfterSeconds(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.min(3600, Math.ceil(seconds)));
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, Math.min(3600, Math.ceil((date - Date.now()) / 1000))) : undefined;
}

async function knownProviderError(response: Response): Promise<ProviderReadErrorCode | undefined> {
  try {
    const payload: unknown = await response.clone().json();
    if (!payload || typeof payload !== 'object') return undefined;
    const root = payload as Record<string, unknown>;
    const nested = root.error && typeof root.error === 'object' ? root.error as Record<string, unknown> : undefined;
    const value = root.code ?? nested?.code ?? (typeof root.error === 'string' ? root.error : undefined);
    if (value === 'MISSING_API_KEY' || value === 'INVALID_API_KEY') return 'credential_invalid';
    if (value === 'IP_NOT_SET') return 'ip_not_set';
    if (value === 'IP_NOT_ALLOWED') return 'ip_not_allowed';
    if (value === 'INSUFFICIENT_SCOPE') return 'insufficient_scope';
  } catch {
    return undefined;
  }
  return undefined;
}

export type ProviderReadRetryOptions = {
  timeoutMs?: number;
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (milliseconds: number) => Promise<void>;
  random?: () => number;
};

export async function providerJson<T>(request: ProviderReadTransport, url: URL, init: RequestInit, parse: (value: unknown) => T, retry: ProviderReadRetryOptions = {}): Promise<T> {
  const timeoutMs = Math.max(250, Math.min(60_000, retry.timeoutMs ?? 8000));
  const maxAttempts = Math.max(1, Math.min(4, Math.trunc(retry.maxAttempts ?? 1)));
  const baseDelayMs = Math.max(0, Math.min(10_000, retry.baseDelayMs ?? 250));
  const maxDelayMs = Math.max(baseDelayMs, Math.min(30_000, retry.maxDelayMs ?? 5000));
  const callerSignal = init.signal ?? undefined;
  const sleep = retry.sleep ?? ((milliseconds: number) => delay(milliseconds, undefined, { signal: callerSignal }));
  const random = retry.random ?? Math.random;
  for (let attempt = 1; ; attempt += 1) {
    try {
      callerSignal?.throwIfAborted();
      const timeout = AbortSignal.timeout(timeoutMs);
      const signal = callerSignal ? AbortSignal.any([callerSignal, timeout]) : timeout;
      const response = await request(url, { ...init, signal });
      if (!response.ok) {
        const known = await knownProviderError(response);
        const code = known ?? (response.status === 401 ? 'credential_invalid' : response.status === 403 ? 'insufficient_scope' : response.status === 429 ? 'rate_limited' : response.status >= 500 ? 'upstream_unavailable' : 'http_error');
        throw new ProviderReadError(code, response.headers.get('x-request-id') ?? response.headers.get('x-correlation-id') ?? undefined, retryAfterSeconds(response.headers.get('retry-after')));
      }
      let body: unknown;
      try {
        body = parseProviderJson(await response.text());
      } catch {
        throw new ProviderReadError('invalid_response');
      }
      try { return parse(body); } catch { throw new ProviderReadError('invalid_response'); }
    } catch (error) {
      callerSignal?.throwIfAborted();
      let classified: ProviderReadError;
      if (error instanceof ProviderReadError) classified = error;
      else if (error instanceof DOMException && error.name === 'TimeoutError') classified = new ProviderReadError('timeout');
      else classified = new ProviderReadError('network_failure');

      const retryable = classified.code === 'timeout' || classified.code === 'rate_limited' || classified.code === 'upstream_unavailable';
      if (!retryable || attempt >= maxAttempts) throw classified;
      const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
      const requested = classified.retryAfterSeconds === undefined ? 0 : classified.retryAfterSeconds * 1000;
      if (requested > maxDelayMs) throw classified;
      const delay = requested || Math.min(maxDelayMs, Math.round(exponential * (0.5 + random())));
      await sleep(delay);
    }
  }
}
