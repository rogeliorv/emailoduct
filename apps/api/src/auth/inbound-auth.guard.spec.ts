import { ExecutionContext, UnauthorizedException } from '@nestjs/common';

jest.mock('../env', () => ({
  __esModule: true,
  default: {
    NODE_ENV: 'development',
    CLERK_SECRET_KEY: undefined,
    INBOUND_SHARED_SECRET: undefined,
    PORT: 7778,
    CORS_ORIGIN: 'http://localhost:7777',
    DATABASE_URL: 'dev.db',
    ANTHROPIC_API_KEY: undefined,
    CLAUDE_MODEL: 'claude-sonnet-4-5',
    INBOUND_DOMAIN: 'in.emailoduct.local',
  },
}));

import env from '../env';
import { ClerkAuthGuard } from './clerk-auth.guard';
import { InboundAuthGuard } from './inbound-auth.guard';

const mockEnv = env as unknown as {
  NODE_ENV: 'development' | 'production' | 'test';
  CLERK_SECRET_KEY: string | undefined;
  INBOUND_SHARED_SECRET: string | undefined;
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

describe('InboundAuthGuard', () => {
  let guard: InboundAuthGuard;
  let clerk: ClerkAuthGuard;

  beforeEach(() => {
    clerk = new ClerkAuthGuard();
    guard = new InboundAuthGuard(clerk);
    mockEnv.CLERK_SECRET_KEY = undefined;
    mockEnv.INBOUND_SHARED_SECRET = undefined;
    mockEnv.NODE_ENV = 'development';
  });

  it('allows in development with no secret + no auth (clerk dev bypass)', async () => {
    await expect(guard.canActivate(makeContext())).resolves.toBe(true);
  });

  describe('with INBOUND_SHARED_SECRET set', () => {
    beforeEach(() => {
      mockEnv.INBOUND_SHARED_SECRET = 'inbound_test_secret';
    });

    it('allows when bearer matches the shared secret', async () => {
      await expect(
        guard.canActivate(makeContext('Bearer inbound_test_secret')),
      ).resolves.toBe(true);
    });

    it('falls back to clerk when bearer is wrong (dev bypass allows it)', async () => {
      mockEnv.NODE_ENV = 'development';
      await expect(
        guard.canActivate(makeContext('Bearer not-the-right-secret')),
      ).resolves.toBe(true);
    });

    it('rejects in production with wrong bearer and no clerk', async () => {
      mockEnv.NODE_ENV = 'production';
      await expect(
        guard.canActivate(makeContext('Bearer wrong')),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
