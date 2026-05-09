import { auth } from '@clerk/nextjs/server';

import 'server-only';

/**
 * Resolves the current user's Clerk session token on the server.
 *
 * - When Clerk is configured and the user is signed in: returns the JWT
 *   that the NestJS backend can verify with `verifyToken()`.
 * - When Clerk is configured but the user is signed out: returns `undefined`.
 * - When Clerk is not configured (no NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY):
 *   returns `undefined` so calls proceed unauthenticated. The backend's
 *   ClerkAuthGuard handles the dev-mode bypass and production fail-closed
 *   semantics; this function never silently swallows other errors.
 */
export async function getServerAuthToken(): Promise<string | undefined> {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return undefined;
  }
  const { getToken } = await auth();
  const token = await getToken();
  return token ?? undefined;
}
