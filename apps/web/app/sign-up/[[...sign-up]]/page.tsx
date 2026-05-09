import { SignUp } from '@clerk/nextjs';

import { AuthNotConfigured } from '@/components/auth-not-configured';

export default function SignUpPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <AuthNotConfigured />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <SignUp />
    </div>
  );
}
