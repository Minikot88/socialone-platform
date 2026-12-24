import { apiErrorSchema } from '@socialone/contracts';

export interface ApiClientOptions {
  baseUrl: string;
  fetcher?: typeof fetch;
}

export class ApiRequestError extends Error {
  constructor(public readonly status: number, message: string, public readonly requestId?: string) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export function createApiClient({ baseUrl, fetcher = fetch }: ApiClientOptions) {
  const base = baseUrl.replace(/\/$/, '');
  const csrfToken = () => typeof document === 'undefined' ? undefined : document.cookie.split(';').map((value) => value.trim()).find((value) => value.startsWith('csrf_token='))?.slice('csrf_token='.length);
  async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const response = await fetcher(new URL(path.replace(/^\//, ''), `${base}/`), {
      ...init,
      credentials: 'include',
      headers: { accept: 'application/json', ...init.headers },
    });
    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null);
      const error = apiErrorSchema.safeParse(payload);
      throw new ApiRequestError(response.status, error.success ? error.data.error.message : `Request failed (${response.status})`, error.success ? error.data.requestId : undefined);
    }
    if (response.status === 204) return undefined as T;
    return await response.json() as T;
  }
  function statefulHeaders(headers?: HeadersInit): Headers {
    const merged = new Headers(headers);
    const token = csrfToken();
    if (token) merged.set('x-csrf-token', token);
    return merged;
  }
  return {
    async getJson<T>(path: string, init?: RequestInit): Promise<T> {
      return requestJson<T>(path, { ...init, method: 'GET' });
    },
    postJson<TInput, TOutput>(path: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(path, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    patchJson<TInput, TOutput>(path: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(path, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    deleteJson<TOutput>(path: string): Promise<TOutput> {
      return requestJson<TOutput>(path, { method: 'DELETE', headers: statefulHeaders() });
    },
    listCatalogProducts<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/catalog/products${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getCatalogAvailability<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/catalog/variants/${encodeURIComponent(variantId)}/availability`, { method: 'GET' });
    },
    getCatalogInputRequirements<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/catalog/variants/${encodeURIComponent(variantId)}/input-requirements`, { method: 'GET' });
    },
    validateCatalogInput<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/catalog/variants/${encodeURIComponent(variantId)}/input-validation`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    listGames<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/games${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    listSocialServices<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/services${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    listSocialPlatforms<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/social/platforms', { method: 'GET' });
    },
    listSocialServiceCategories<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/social/categories', { method: 'GET' });
    },
    getSocialService<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/services/${encodeURIComponent(id)}`, { method: 'GET' });
    },
    getSocialServiceAvailability<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/services/${encodeURIComponent(id)}/availability`, { method: 'GET' });
    },
    getSocialServiceInputRequirements<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/variants/${encodeURIComponent(variantId)}/input-requirements`, { method: 'GET' });
    },
    validateSocialServiceInput<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/variants/${encodeURIComponent(variantId)}/input-validation`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    previewSocialServicePrice<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/variants/${encodeURIComponent(variantId)}/price-preview`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    listAdminSocialServices<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/services${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getAdminSocialService<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/services/${encodeURIComponent(id)}`, { method: 'GET' });
    },
    createSocialService<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/social/admin/services', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateSocialService<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/services/${encodeURIComponent(id)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    archiveSocialService<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/services/${encodeURIComponent(id)}`, { method: 'DELETE', headers: statefulHeaders() });
    },
    setSocialServiceAvailability<TOutput>(id: string, enabled: boolean): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/services/${encodeURIComponent(id)}/${enabled ? 'resume' : 'pause'}`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: '{}' });
    },
    createSocialServiceVariant<TInput, TOutput>(serviceId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/services/${encodeURIComponent(serviceId)}/variants`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateSocialServiceVariant<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/variants/${encodeURIComponent(variantId)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    setSocialServicePrice<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/variants/${encodeURIComponent(variantId)}/prices`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    getSocialProviderReadiness<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/variants/${encodeURIComponent(variantId)}/provider-readiness`, { method: 'GET' });
    },
    createSocialProviderMapping<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/variants/${encodeURIComponent(variantId)}/provider-mappings`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateSocialProviderMapping<TOutput>(mappingId: string, active: boolean): Promise<TOutput> {
      return requestJson<TOutput>(`v1/social/admin/provider-mappings/${encodeURIComponent(mappingId)}/status`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ active }) });
    },
    listMemberships<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/memberships${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getMembership<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/memberships/${encodeURIComponent(id)}`, { method: 'GET' });
    },
    listMembershipBrands<TOutput>(): Promise<TOutput> { return requestJson<TOutput>('v1/digital/memberships/brands', { method: 'GET' }); },
    listMobileNetworks<TOutput>(): Promise<TOutput> { return requestJson<TOutput>('v1/digital/mobile/networks', { method: 'GET' }); },
    listMobileTopups<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/mobile/products${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    listPrepaidCards<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/prepaid/cards${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    listPrepaidBrands<TOutput>(): Promise<TOutput> { return requestJson<TOutput>('v1/digital/prepaid/brands', { method: 'GET' }); },
    listAffiliateOffers<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/affiliate-offers${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getDigitalInputRequirements<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/variants/${encodeURIComponent(variantId)}/input-requirements`, { method: 'GET' });
    },
    validateDigitalInput<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/variants/${encodeURIComponent(variantId)}/input-validation`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    previewDigitalPrice<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/variants/${encodeURIComponent(variantId)}/price-preview`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    importDigitalStock<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/admin/variants/${encodeURIComponent(variantId)}/stock/import`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    getGame<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/games/${encodeURIComponent(id)}`, { method: 'GET' });
    },
    getGameServers<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/games/${encodeURIComponent(id)}/servers`, { method: 'GET' });
    },
    validateGamePackageInput<TInput, TOutput>(gameId: string, variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/games/${encodeURIComponent(gameId)}/packages/${encodeURIComponent(variantId)}/input-validation`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    getGameProviderReadiness<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/games/admin/packages/${encodeURIComponent(variantId)}/provider-readiness`, { method: 'GET' });
    },
    createGameProviderMapping<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/games/packages/${encodeURIComponent(variantId)}/provider-mappings`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateGameProviderMapping<TOutput>(mappingId: string, active: boolean): Promise<TOutput> {
      return requestJson<TOutput>(`api/v1/games/provider-mappings/${encodeURIComponent(mappingId)}/status`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ active }) });
    },
  };
}
