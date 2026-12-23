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
  return {
    async getJson<T>(path: string, init?: RequestInit): Promise<T> {
      const response = await fetcher(new URL(path.replace(/^\//, ''), `${base}/`), {
        ...init,
        method: 'GET',
        headers: { accept: 'application/json', ...init?.headers },
      });
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        const error = apiErrorSchema.safeParse(payload);
        throw new ApiRequestError(response.status, error.success ? error.data.message : `Request failed (${response.status})`, error.success ? error.data.requestId : undefined);
      }
      return await response.json() as T;
    },
  };
}
