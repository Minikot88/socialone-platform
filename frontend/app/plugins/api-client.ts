import { createApiClient } from '@socialone/api-client';

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig();
  const api = createApiClient({ baseUrl: config.public.apiBaseUrl || 'http://127.0.0.1:3001' });
  return { provide: { api } };
});
