import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiFetch, apiFetchPaginated } from '../api';

describe('api client', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('apiFetch', () => {
    it('returns data on a successful envelope', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'OK', data: { id: 'x' } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await expect(apiFetch<{ id: string }>('/path')).resolves.toEqual({
        id: 'x',
      });
    });

    it('throws ApiError on non-2xx responses', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'oops' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      await expect(apiFetch('/path')).rejects.toBeInstanceOf(ApiError);
    });

    it('throws ApiError when 200 response has success: false', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, message: 'rejected', data: null }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await expect(apiFetch('/path')).rejects.toMatchObject({
        message: 'rejected',
      });
    });

    it('attaches Bearer token when provided', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'OK', data: null }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await apiFetch('/path', { token: 'jwt-token' });
      const init = vi.mocked(globalThis.fetch).mock
        .calls[0]?.[1] as RequestInit;
      const headers = init.headers as Record<string, string>;
      expect(headers.Authorization).toBe('Bearer jwt-token');
    });
  });

  describe('apiFetchPaginated', () => {
    it('returns the full envelope including meta', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            message: 'OK',
            data: [{ id: 'a' }, { id: 'b' }],
            meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const result = await apiFetchPaginated<{ id: string }>('/path');
      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
    });

    it('throws ApiError when paginated response has success: false', async () => {
      vi.mocked(globalThis.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false, message: 'rejected' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      await expect(apiFetchPaginated('/path')).rejects.toBeInstanceOf(ApiError);
    });
  });
});
