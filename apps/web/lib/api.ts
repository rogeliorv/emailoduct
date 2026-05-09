import type { ApiResponse, PaginatedResponse } from '@repo/shared';

import env from './env';

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  /** Bearer token to attach. Pass the result of getServerAuthToken() in
   * server components, or omit in client components (the proxy routes
   * forward auth automatically). */
  token?: string;
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const baseUrl = env.API_URL ?? 'http://localhost:7778';

async function rawFetch(
  path: string,
  options: RequestOptions = {},
): Promise<unknown> {
  const { body, token, headers, ...rest } = options;
  const res = await fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      `API request failed: ${res.status} ${res.statusText}`,
      payload,
    );
  }

  return payload;
}

/**
 * Typed API client for calling the NestJS backend.
 *
 * - Automatically prepends the base URL (server-only `API_URL` env var)
 * - JSON-encodes the body and forwards an optional Bearer token
 * - Unwraps the `ApiResponse<T>` envelope and returns `data`
 * - Throws `ApiError` on non-2xx responses or `success: false` payloads
 */
export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const payload = (await rawFetch(path, options)) as ApiResponse<T>;
  if (!payload || payload.success === false) {
    throw new ApiError(
      200,
      payload?.message ?? 'API returned success: false',
      payload,
    );
  }
  return payload.data;
}

/**
 * Paginated variant: returns the full envelope (data + meta) since callers
 * usually need both the items and the page info. Throws on `success: false`.
 */
export async function apiFetchPaginated<T>(
  path: string,
  options: RequestOptions = {},
): Promise<PaginatedResponse<T>> {
  const payload = (await rawFetch(path, options)) as
    | PaginatedResponse<T>
    | { success: false; message: string };
  if (!payload || payload.success === false) {
    throw new ApiError(
      200,
      (payload as { message?: string })?.message ??
        'API returned success: false',
      payload,
    );
  }
  return payload;
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'body'>) =>
    apiFetch<T>(path, { ...options, method: 'GET' }),
  getPaginated: <T>(path: string, options?: Omit<RequestOptions, 'body'>) =>
    apiFetchPaginated<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, 'body'>) =>
    apiFetch<T>(path, { ...options, method: 'DELETE' }),
};
