import { verifyToken } from '@clerk/backend';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import env from '../env';
import type { AuthenticatedRequest } from './auth.types';

@Injectable()
export class ClerkAuthGuard implements CanActivate {
  private readonly logger = new Logger(ClerkAuthGuard.name);

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!env.CLERK_SECRET_KEY) {
      // Fail closed everywhere except local development and test runs.
      // Any other environment (staging, production, preview) requires Clerk.
      const allowBypass =
        env.NODE_ENV === 'development' || env.NODE_ENV === 'test';
      if (!allowBypass) {
        throw new InternalServerErrorException(
          'CLERK_SECRET_KEY is required in non-development environments',
        );
      }
      if (env.NODE_ENV === 'development') {
        this.logger.warn(
          'CLERK_SECRET_KEY not set - auth guard bypassed (dev only)',
        );
      }
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing authorization token');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new UnauthorizedException('Missing authorization token');
    }

    try {
      const payload = await verifyToken(token, {
        secretKey: env.CLERK_SECRET_KEY,
      });
      request.auth = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
