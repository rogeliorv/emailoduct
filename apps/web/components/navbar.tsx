'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { SignInButton, useAuth, UserButton } from '@clerk/nextjs';

import { ThemeToggle } from '@/components/theme-toggle';
import { Button, buttonVariants } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

const links = [
  { href: '/', label: 'Home' },
  { href: '/dashboard', label: 'Dashboard' },
];

function AuthButtons({ mobile }: { mobile?: boolean }) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return mobile ? (
      <Link href="#" className={cn(buttonVariants(), 'mt-4')}>
        Sign In
      </Link>
    ) : (
      <Link href="#" className={cn(buttonVariants({ size: 'sm' }), 'ml-2')}>
        Sign In
      </Link>
    );
  }

  return <ClerkAuthButtons mobile={mobile} />;
}

function ClerkAuthButtons({ mobile }: { mobile?: boolean }) {
  const { isSignedIn } = useAuth();

  if (isSignedIn) {
    return <UserButton />;
  }

  return (
    <SignInButton mode="modal">
      <Button
        size={mobile ? 'default' : 'sm'}
        className={mobile ? 'mt-4' : 'ml-2'}
      >
        Sign In
      </Button>
    </SignInButton>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Emailoduct
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
            >
              {link.label}
            </Link>
          ))}
          <ThemeToggle />
          <AuthButtons />
        </nav>

        <Sheet>
          <SheetTrigger
            render={<Button variant="ghost" size="icon" />}
            className="md:hidden"
          >
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="right" className="w-64">
            <nav className="mt-8 flex flex-col gap-2">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    buttonVariants({ variant: 'ghost' }),
                    'justify-start',
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <AuthButtons mobile />
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
