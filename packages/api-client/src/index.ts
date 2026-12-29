import { apiErrorSchema, catalogPublicationReadinessSchema, type CatalogPublicationReadiness } from '@socialone/contracts';

export interface ApiClientOptions {
  baseUrl: string;
  fetcher?: typeof fetch;
  validateRequest?: (path: string, init: RequestInit) => void;
}

export class ApiRequestError extends Error {
  constructor(public readonly status: number, message: string, public readonly requestId?: string) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export function createApiClient({ baseUrl, fetcher = fetch, validateRequest }: ApiClientOptions) {
  const base = baseUrl.replace(/\/$/, '');
  const csrfToken = () => typeof document === 'undefined' ? undefined : document.cookie.split(';').map((value) => value.trim()).find((value) => value.startsWith('csrf_token='))?.slice('csrf_token='.length);
  async function requestJson<T>(path: string, init: RequestInit): Promise<T> {
    validateRequest?.(path, init);
    const headers = new Headers(init.headers);
    if (!headers.has('accept')) headers.set('accept', 'application/json');
    const response = await fetcher(new URL(path.replace(/^\//, ''), `${base}/`), {
      ...init,
      credentials: 'include',
      headers,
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
    async getCatalogPublicationReadiness(productId: string, signal?: AbortSignal): Promise<CatalogPublicationReadiness> {
      const result = await requestJson<unknown>(`v1/catalog/admin/products/${encodeURIComponent(productId)}/publication-readiness`, { method: 'GET', cache: 'no-store', signal });
      const parsed = catalogPublicationReadinessSchema.parse(result);
      if (parsed.product_id !== productId) throw new Error('Publication readiness product mismatch');
      return parsed;
    },
    async getJson<T>(path: string, init?: RequestInit): Promise<T> {
      return requestJson<T>(path, { ...init, method: 'GET' });
    },
    getCommerceCart<TOutput>(marketId?: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/commerce/cart${marketId ? `?marketId=${encodeURIComponent(marketId)}` : ''}`, { method: 'GET' });
    },
    createCommerceCart<TOutput>(marketId: string): Promise<TOutput> {
      return requestJson<TOutput>('v1/commerce/cart', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ marketId }) });
    },
    addCommerceCartItem<TInput, TOutput>(cartId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/commerce/cart/${encodeURIComponent(cartId)}/items`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateCommerceCartItem(cartId: string, itemId: string, quantity: string): Promise<unknown> {
      return requestJson(`v1/commerce/cart/${encodeURIComponent(cartId)}/items/${encodeURIComponent(itemId)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ quantity }) });
    },
    removeCommerceCartItem(cartId: string, itemId: string): Promise<{ removed: boolean }> {
      return requestJson(`v1/commerce/cart/${encodeURIComponent(cartId)}/items/${encodeURIComponent(itemId)}`, { method: 'DELETE', headers: statefulHeaders() });
    },
    previewCommerceCheckout<TOutput>(cartId: string, promotionCode?: string): Promise<TOutput> {
      const query = new URLSearchParams({ cartId }); if (promotionCode) query.set('promotionCode', promotionCode);
      return requestJson<TOutput>(`v1/commerce/checkout/preview?${query}`, { method: 'GET' });
    },
    checkoutCommerce<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/commerce/checkout', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    listMyOrders<TOutput>(query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/commerce/orders/me${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    getMyOrder<TOutput>(id: string): Promise<TOutput> { return requestJson<TOutput>(`v1/commerce/orders/me/${encodeURIComponent(id)}`, { method: 'GET' }); },
    listMyReceipts<TOutput>(query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/commerce/receipts/me${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    listNotifications<TOutput>(query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/notifications${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    setNotificationPreference<TInput, TOutput>(body: TInput): Promise<TOutput> { return requestJson<TOutput>('v1/notifications/preferences', { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) }); },
    listMySupportTickets<TOutput>(query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/support/tickets/me${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    createSupportTicket<TInput, TOutput>(body: TInput): Promise<TOutput> { return requestJson<TOutput>('v1/support/tickets', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) }); },
    createProductReview<TInput, TOutput>(body: TInput): Promise<TOutput> { return requestJson<TOutput>('v1/support/reviews', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) }); },
    reportProductReview<TInput, TOutput>(reviewId: string, body: TInput): Promise<TOutput> { return requestJson<TOutput>(`v1/support/reviews/${encodeURIComponent(reviewId)}/report`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) }); },
    listAdminReviewReports<TOutput>(query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/support/admin/review-reports${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    resolveAdminReviewReport<TInput, TOutput>(reportId: string, body: TInput): Promise<TOutput> { return requestJson<TOutput>(`v1/support/admin/review-reports/${encodeURIComponent(reportId)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) }); },
    listAdminProviders<TOutput>(): Promise<TOutput> { return requestJson<TOutput>('v1/admin/providers', { method: 'GET' }); },
    listAdminProviderSyncRuns<TOutput>(code: string, query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/admin/providers/${encodeURIComponent(code)}/sync-runs${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    getAdminProviderHealth<TOutput>(code: string): Promise<TOutput> { return requestJson<TOutput>(`v1/admin/providers/${encodeURIComponent(code)}/health`, { method: 'GET' }); },
    listAdminProviderProducts<TOutput>(code: string, query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/admin/providers/${encodeURIComponent(code)}/products${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    listAdminProviderMappings<TOutput>(code: string, query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/admin/providers/${encodeURIComponent(code)}/mappings${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    listAdminProviderBalances<TOutput>(code: string, query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/admin/providers/${encodeURIComponent(code)}/balances${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    previewAdminProviderCatalog<TOutput>(code: string, system = 'game-topup'): Promise<TOutput> { const query = new URLSearchParams({ system }); return requestJson<TOutput>(`v1/admin/providers/${encodeURIComponent(code)}/catalog-preview?${query}`, { method: 'GET' }); },
    getAdminReport<TOutput>(scope: string, query = ''): Promise<TOutput> { return requestJson<TOutput>(`v1/reports/admin/${encodeURIComponent(scope)}${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' }); },
    listMyFinanceWallets<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/finance/wallets/me', { method: 'GET' });
    },
    listMyFinanceWalletEntries<TOutput>(walletId: string, query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/finance/wallets/me/${encodeURIComponent(walletId)}/entries${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    listFinancePaymentMethods<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/finance/payment-methods', { method: 'GET' });
    },
    getFinancePaymentReadiness<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/finance/payment-readiness', { method: 'GET' });
    },
    listMyFinancePayments<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/finance/payments/me${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    listMyFinanceRefunds<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/finance/refunds/me${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getMyFinancePayment<TOutput>(paymentId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/finance/payments/me/${encodeURIComponent(paymentId)}`, { method: 'GET' });
    },
    getMyFinanceRefund<TOutput>(refundId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/finance/refunds/me/${encodeURIComponent(refundId)}`, { method: 'GET' });
    },
    requestFinanceRefund<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/finance/refunds', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    listActivities<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/content/activities${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getActivity<TOutput>(idOrSlug: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/content/activities/${encodeURIComponent(idOrSlug)}`, { method: 'GET' });
    },
    listActivePromotions<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/content/promotions', { method: 'GET' });
    },
    evaluatePromotion<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/content/promotions/evaluate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    createAdminActivity<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/content/admin/activities', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateAdminActivity<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/content/admin/activities/${encodeURIComponent(id)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    listAdminPromotions<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/content/admin/promotions${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    createAdminPromotion<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/content/admin/promotions', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateAdminPromotion<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/content/admin/promotions/${encodeURIComponent(id)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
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
      return requestJson<TOutput>(`v1/catalog/products${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getCatalogAvailability<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/catalog/variants/${encodeURIComponent(variantId)}/availability`, { method: 'GET' });
    },
    getCatalogInputRequirements<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/catalog/variants/${encodeURIComponent(variantId)}/input-requirements`, { method: 'GET' });
    },
    validateCatalogInput<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/catalog/variants/${encodeURIComponent(variantId)}/input-validation`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    listGames<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/games${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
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
      return requestJson<TOutput>(`v1/social/admin/services/${encodeURIComponent(id)}/${enabled ? 'resume' : 'pause'}`, { method: 'POST', headers: statefulHeaders() });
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
    listMarketplaceListings<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/listings${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getMarketplaceListing<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/listings/${encodeURIComponent(id)}`, { method: 'GET' });
    },
    listMyMarketplaceListings<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/me/listings${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    listMarketplaceAdminListings<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/admin/listings${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    moderateMarketplaceListing<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/admin/listings/${encodeURIComponent(id)}/moderation`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    listMarketplaceListingReports<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/admin/listing-reports${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    createMarketplaceListing<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/marketplace/listings', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateMarketplaceListing<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/listings/${encodeURIComponent(id)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    submitMarketplaceListing<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/listings/${encodeURIComponent(id)}/submit`, { method: 'POST', headers: statefulHeaders() });
    },
    archiveMarketplaceListing<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/listings/${encodeURIComponent(id)}/archive`, { method: 'POST', headers: statefulHeaders() });
    },
    reportMarketplaceListing<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/listings/${encodeURIComponent(id)}/reports`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    addMarketplaceListingContact<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/listings/${encodeURIComponent(id)}/contacts`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    addMarketplaceListingImage<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/listings/${encodeURIComponent(id)}/images`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    listMarketplaceGear<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/gear${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    getMarketplaceGear<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/gear/${encodeURIComponent(id)}`, { method: 'GET' });
    },
    listMarketplaceGearOffers<TOutput>(productId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/gear/${encodeURIComponent(productId)}/offers`, { method: 'GET' });
    },
    listMarketplaceGearCategories<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/marketplace/gear/categories', { method: 'GET' });
    },
    listMarketplaceGearBrands<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/marketplace/gear/brands', { method: 'GET' });
    },
    createMarketplaceGear<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/marketplace/admin/gear', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateMarketplaceGear<TInput, TOutput>(productId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/admin/gear/${encodeURIComponent(productId)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    createMarketplaceGearAffiliateOffer<TInput, TOutput>(productId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/admin/gear/${encodeURIComponent(productId)}/offers`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    marketplaceAffiliateRedirectUrl(productId: string, offerId: string): URL {
      return new URL(`v1/marketplace/gear/${encodeURIComponent(productId)}/offers/${encodeURIComponent(offerId)}/redirect`, `${base}/`);
    },
    listMarketplaceAffiliatePrograms<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/digital/admin/affiliate-programs', { method: 'GET' });
    },
    createMarketplaceAffiliateProgram<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/digital/admin/affiliate-programs', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateMarketplaceAffiliateProgram<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/admin/affiliate-programs/${encodeURIComponent(id)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    createMarketplaceAffiliateOffer<TInput, TOutput>(body: TInput): Promise<TOutput> {
      return requestJson<TOutput>('v1/digital/admin/affiliate-offers', { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateMarketplaceAffiliateOffer<TInput, TOutput>(id: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/admin/affiliate-offers/${encodeURIComponent(id)}`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    setMarketplaceAffiliateOfferStatus<TOutput>(id: string, status: 'draft' | 'active' | 'inactive'): Promise<TOutput> {
      return requestJson<TOutput>(`v1/digital/admin/affiliate-offers/${encodeURIComponent(id)}/status`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ status }) });
    },
    getMarketplaceAffiliateReport<TOutput>(query = ''): Promise<TOutput> {
      return requestJson<TOutput>(`v1/marketplace/admin/affiliate-report${query ? `?${query.replace(/^\?/, '')}` : ''}`, { method: 'GET' });
    },
    listFeaturedMarketplaceGear<TOutput>(): Promise<TOutput> {
      return requestJson<TOutput>('v1/marketplace/gear/featured', { method: 'GET' });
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
      return requestJson<TOutput>(`v1/games/${encodeURIComponent(id)}`, { method: 'GET' });
    },
    getGameServers<TOutput>(id: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/games/${encodeURIComponent(id)}/servers`, { method: 'GET' });
    },
    validateGamePackageInput<TInput, TOutput>(gameId: string, variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/games/${encodeURIComponent(gameId)}/packages/${encodeURIComponent(variantId)}/input-validation`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    },
    getGameProviderReadiness<TOutput>(variantId: string): Promise<TOutput> {
      return requestJson<TOutput>(`v1/games/admin/packages/${encodeURIComponent(variantId)}/provider-readiness`, { method: 'GET' });
    },
    createGameProviderMapping<TInput, TOutput>(variantId: string, body: TInput): Promise<TOutput> {
      return requestJson<TOutput>(`v1/games/packages/${encodeURIComponent(variantId)}/provider-mappings`, { method: 'POST', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(body) });
    },
    updateGameProviderMapping<TOutput>(mappingId: string, active: boolean): Promise<TOutput> {
      return requestJson<TOutput>(`v1/games/provider-mappings/${encodeURIComponent(mappingId)}/status`, { method: 'PATCH', headers: statefulHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ active }) });
    },
  };
}
