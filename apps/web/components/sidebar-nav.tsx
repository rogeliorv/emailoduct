'use client';

import {
  Beaker,
  Inbox,
  Mail,
  PlugZap,
  Send,
  Sparkles,
  Webhook,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/utils';

const items = [
  { href: '/dashboard', label: 'Overview', icon: Inbox },
  { href: '/dashboard/skills', label: 'Skills', icon: Sparkles },
  { href: '/dashboard/endpoints', label: 'Endpoints', icon: PlugZap },
  { href: '/dashboard/webhooks', label: 'Webhooks', icon: Webhook },
  { href: '/dashboard/emails', label: 'Emails', icon: Mail },
  { href: '/dashboard/test', label: 'Test extractor', icon: Beaker },
  { href: '/dashboard/simulate', label: 'Send test email', icon: Send },
];

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1 p-2">
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== '/dashboard' && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors',
              active
                ? 'bg-muted font-medium text-foreground'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
