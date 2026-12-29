import { createApiClient } from '@socialone/api-client';
import { assertServerApiRead, createServerApiFetcher } from '../utils/private-api-fetch';

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const baseUrl = config.public.apiBaseUrl || 'http://127.0.0.1:8000';
  if (import.meta.server) {
    const session = useCookie<string | null>('session', { readonly: true }).value;
    const cacheControl = useResponseHeader('cache-control');
    const fetcher = createServerApiFetcher(baseUrl, session, () => { cacheControl.value = 'private, no-store'; });
    return { provide: { api: createApiClient({ baseUrl, fetcher, validateRequest: assertServerApiRead }) } };
  }
  return { provide: { api: createApiClient({ baseUrl }) } };
});
