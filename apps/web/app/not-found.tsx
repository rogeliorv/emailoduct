import { LinkButton } from '@/components/link-button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
      <h1 className="text-6xl font-bold">404</h1>
      <h2 className="text-xl font-medium text-muted-foreground">
        Page not found
      </h2>
      <p className="text-sm text-muted-foreground">
        The page you are looking for does not exist.
      </p>
      <LinkButton href="/" className="mt-4">
        Back to Home
      </LinkButton>
    </div>
  );
}
