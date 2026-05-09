import { Repository } from 'typeorm';

import { User } from '../entities/user.entity';

/**
 * Resolves a User record from a Clerk subject ID.
 *
 * In dev mode (no Clerk), Clerk subject is undefined. We still need a stable
 * single-user identity so all data belongs to one workspace - we use a fixed
 * demo user. In production this is never reached because ClerkAuthGuard fails
 * closed.
 */
export async function getOrCreateUser(
  userRepo: Repository<User>,
  clerkUserId?: string,
): Promise<User> {
  if (clerkUserId) {
    const existing = await userRepo.findOneBy({ clerkId: clerkUserId });
    if (existing) return existing;
    return userRepo.save({
      clerkId: clerkUserId,
      email: `${clerkUserId}@unknown.local`,
      name: null,
    });
  }

  const demo = await userRepo.findOneBy({ clerkId: 'demo_clerk_id' });
  if (demo) return demo;
  return userRepo.save({
    clerkId: 'demo_clerk_id',
    email: 'demo@example.com',
    name: 'Demo User',
  });
}
