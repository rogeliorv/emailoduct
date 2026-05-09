import type { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  auth: Record<string, unknown>;
}
