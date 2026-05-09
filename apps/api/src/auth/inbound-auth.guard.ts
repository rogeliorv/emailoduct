import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import env from '../env';
import type { AuthenticatedRequest } from './auth.types';
import { ClerkAuthGuard } from './clerk-auth.guard';

/**
 * Auth for POST /api/inbound.
 *
 * Two valid callers:
 *   1. The MX worker (Cloudflare Email Routing or equivalent) which sends
 *      `Authorization: Bearer <INBOUND_SHARED_SECRET>`.
 *   2. The dashboard's "Send test email" simulator, which forwards a Clerk
 *      session token via the proxy.
 *
 * Resolution order:
 *   - If INBOUND_SHARED_SECRET is set AND the request's bearer matches: allow.
 *   - Otherwise delegate to ClerkAuthGuard (which dev-bypasses without keys
 *     and fails closed in non-development environments).
 */
@Injectable()
export class InboundAuthGuard implements CanActivate {
  private readonly logger = new Logger(InboundAuthGuard.name);

  constructor(private readonly clerkGuard: ClerkAuthGuard) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (env.INBOUND_SHARED_SECRET) {
      const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
      const auth = request.headers.authorization;
      if (auth?.startsWith('Bearer ')) {
        const token = auth.slice(7).trim();
        if (token && token === env.INBOUND_SHARED_SECRET) {
          // Mark the request so downstream code knows it's an MX worker.
          request.auth = { source: 'inbound_shared_secret' };
          return true;
        }
      }
    }

    // Fall back to the regular Clerk path (which itself dev-bypasses when
    // CLERK_SECRET_KEY is unset, and fails closed otherwise).
    try {
      return await this.clerkGuard.canActivate(context);
    } catch (e) {
      // Re-throw as Unauthorized rather than InternalServerError when the
      // shared-secret check has already failed.
      if (env.NODE_ENV === 'production' && !env.CLERK_SECRET_KEY) {
        throw new UnauthorizedException(
          'Inbound endpoint requires INBOUND_SHARED_SECRET or Clerk auth',
        );
      }
      throw e;
    }
  }
}
