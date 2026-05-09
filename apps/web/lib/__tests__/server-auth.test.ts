import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authMock = vi.fn();
vi.mock('@clerk/nextjs/server', () => ({
  auth: () => authMock(),
}));

import { getServerAuthToken } from '../server-auth';

describe('getServerAuthToken', () => {
  const ORIGINAL = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  beforeEach(() => {
    authMock.mockReset();
  });

  afterEach(() => {
    if (ORIGINAL === undefined) {
      delete process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
    } else {
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = ORIGINAL;
    }
  });

  it('returns undefined when Clerk is not configured', async () => {
    delete process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
    await expect(getServerAuthToken()).resolves.toBeUndefined();
    expect(authMock).not.toHaveBeenCalled();
  });

  it('returns the Clerk JWT when the user is signed in', async () => {
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_x';
    authMock.mockResolvedValueOnce({
      getToken: vi.fn().mockResolvedValue('jwt-token'),
    });
    await expect(getServerAuthToken()).resolves.toBe('jwt-token');
  });

  it('returns undefined when Clerk is configured but user is signed out', async () => {
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_x';
    authMock.mockResolvedValueOnce({
      getToken: vi.fn().mockResolvedValue(null),
    });
    await expect(getServerAuthToken()).resolves.toBeUndefined();
  });

  it('propagates unexpected Clerk errors instead of silently swallowing them', async () => {
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = 'pk_test_x';
    authMock.mockRejectedValueOnce(new Error('unexpected clerk failure'));
    await expect(getServerAuthToken()).rejects.toThrow(
      'unexpected clerk failure',
    );
  });
});
