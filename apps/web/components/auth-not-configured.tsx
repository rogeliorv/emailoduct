import { LinkButton } from '@/components/link-button';

/**
 * Fallback shown on /sign-in and /sign-up when Clerk is not configured.
 * Keeps the bundled Clerk UI out of the dev experience until keys are set.
 */
export function AuthNotConfigured() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
      <h1 className="text-2xl font-bold">Auth Not Configured</h1>
      <p className="text-muted-foreground">
        Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY to enable authentication.
      </p>
      <LinkButton href="/">Back to Home</LinkButton>
    </div>
  );
}
