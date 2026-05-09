import {
  ExecutionContext,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

// Hoisted by Jest above all imports. Mutable so each test can change the env.
jest.mock('../env', () => ({
  __esModule: true,
  default: {
    NODE_ENV: 'development',
    CLERK_SECRET_KEY: undefined,
    PORT: 7778,
    CORS_ORIGIN: 'http://localhost:7777',
    DATABASE_URL: 'dev.db',
  },
}));

import env from '../env';
import { ClerkAuthGuard } from './clerk-auth.guard';

const mockEnv = env as unknown as {
  NODE_ENV: 'development' | 'production' | 'test';
  CLERK_SECRET_KEY: string | undefined;
};

function makeContext(authHeader?: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        headers: authHeader ? { authorization: authHeader } : {},
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('ClerkAuthGuard', () => {
  let guard: ClerkAuthGuard;

  beforeEach(() => {
    guard = new ClerkAuthGuard();
    mockEnv.CLERK_SECRET_KEY = undefined;
    mockEnv.NODE_ENV = 'development';
  });

  describe('without CLERK_SECRET_KEY', () => {
    it('bypasses in development', async () => {
      mockEnv.NODE_ENV = 'development';
      await expect(guard.canActivate(makeContext())).resolves.toBe(true);
    });

    it('bypasses in test', async () => {
      mockEnv.NODE_ENV = 'test';
      await expect(guard.canActivate(makeContext())).resolves.toBe(true);
    });

    it('FAILS CLOSED in production', async () => {
      mockEnv.NODE_ENV = 'production';
      await expect(guard.canActivate(makeContext())).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  describe('with CLERK_SECRET_KEY', () => {
    beforeEach(() => {
      mockEnv.CLERK_SECRET_KEY = 'sk_test_fake';
    });

    it('rejects requests without an Authorization header', async () => {
      await expect(guard.canActivate(makeContext())).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects requests with a non-Bearer scheme', async () => {
      await expect(
        guard.canActivate(makeContext('Basic abc')),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects requests with an empty Bearer token', async () => {
      await expect(
        guard.canActivate(makeContext('Bearer ')),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
