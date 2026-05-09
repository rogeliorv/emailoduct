import {
  ArrowRight,
  Mail,
  PlugZap,
  Sparkles,
  Webhook as WebhookIcon,
} from 'lucide-react';
import Link from 'next/link';

import type {
  EmailResponse,
  EndpointResponse,
  SkillResponse,
  WebhookResponse,
} from '@repo/shared';

import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { api } from '@/lib/api';
import { getServerAuthToken } from '@/lib/server-auth';
import { cn } from '@/lib/utils';

async function fetchAll(): Promise<{
  skills: SkillResponse[];
  endpoints: EndpointResponse[];
  webhooks: WebhookResponse[];
  emails: EmailResponse[];
}> {
  const token = await getServerAuthToken();
  const opts = { cache: 'no-store' as const, token };
  const [skills, endpoints, webhooks, emails] = await Promise.all([
    api.get<SkillResponse[]>('/api/skills', opts).catch(() => []),
    api.get<EndpointResponse[]>('/api/endpoints', opts).catch(() => []),
    api.get<WebhookResponse[]>('/api/webhooks', opts).catch(() => []),
    api.get<EmailResponse[]>('/api/emails', opts).catch(() => []),
  ]);
  return { skills, endpoints, webhooks, emails };
}

export default async function DashboardOverview() {
  const { skills, endpoints, webhooks, emails } = await fetchAll();
  const customSkills = skills.filter((s) => !s.isLibrary).length;

  const cards = [
    {
      label: 'Skills',
      value: skills.length,
      hint: `${customSkills} custom + ${skills.length - customSkills} library`,
      href: '/dashboard/skills',
      icon: Sparkles,
    },
    {
      label: 'Endpoints',
      value: endpoints.length,
      hint:
        endpoints.length === 0
          ? 'Create one to receive email'
          : 'Active addresses',
      href: '/dashboard/endpoints',
      icon: PlugZap,
    },
    {
      label: 'Webhooks',
      value: webhooks.length,
      hint:
        webhooks.length === 0
          ? 'Add a destination URL'
          : 'Configured destinations',
      href: '/dashboard/webhooks',
      icon: WebhookIcon,
    },
    {
      label: 'Emails',
      value: emails.length,
      hint: emails.length === 0 ? 'Send a test email' : 'Recent ingested',
      href: '/dashboard/emails',
      icon: Mail,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Email-to-webhook extraction with Claude. Define skills as prompts,
          point endpoints at them, and forward email.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className="group rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex items-center justify-between">
                <CardDescription>{c.label}</CardDescription>
                <Icon className="size-4 text-muted-foreground" />
              </div>
              <div className="mt-2 text-2xl font-bold">{c.value}</div>
              <div className="mt-1 text-xs text-muted-foreground">{c.hint}</div>
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent emails</CardTitle>
            <CardDescription>
              {emails.length === 0
                ? 'No emails yet. Send a test email or create an endpoint.'
                : 'Latest 10 messages received and processed.'}
            </CardDescription>
          </div>
          <Link
            href="/dashboard/emails"
            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
          >
            View all
            <ArrowRight className="ml-1 size-3" />
          </Link>
        </CardHeader>
        <CardContent>
          {emails.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-muted/40 p-6 text-center">
              <p className="text-sm text-muted-foreground">
                Get started: create a webhook, then an endpoint, then send a
                test email.
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <Link
                  href="/dashboard/webhooks"
                  className={cn(buttonVariants({ size: 'sm' }))}
                >
                  Create webhook
                </Link>
                <Link
                  href="/dashboard/endpoints"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                  )}
                >
                  Create endpoint
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-0">
              {emails.slice(0, 10).map((email, i, arr) => (
                <div key={email.id}>
                  <Link
                    href={`/dashboard/emails/${email.id}`}
                    className="flex items-center justify-between rounded-lg py-2.5 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0 flex-1 pr-3">
                      <div className="truncate text-sm font-medium">
                        {email.subject || '(no subject)'}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {email.fromAddr} → {email.toAddr}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {email.extractions.length > 0 && (
                        <Badge variant="secondary" className="text-[10px]">
                          {email.extractions.length} extraction
                          {email.extractions.length === 1 ? '' : 's'}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {new Date(email.receivedAt).toLocaleString()}
                      </span>
                    </div>
                  </Link>
                  {i < Math.min(arr.length, 10) - 1 && <Separator />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
