import {
  Beaker,
  Inbox,
  Mail,
  PlugZap,
  Sparkles,
  Webhook as WebhookIcon,
} from 'lucide-react';

import { LinkButton } from '@/components/link-button';
import { Navbar } from '@/components/navbar';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const features = [
  {
    icon: Inbox,
    title: 'Forward email to an address',
    description:
      'Each endpoint gets its own inbound address. Your customers, vendors, or systems email it directly.',
  },
  {
    icon: Sparkles,
    title: 'Skills are just prompts',
    description:
      'Define what you want extracted as a prompt. The platform calls Claude and validates the JSON output.',
  },
  {
    icon: PlugZap,
    title: 'Multiple skills per endpoint',
    description:
      'Bind any number of skills to one address. Each runs independently and produces its own delivery.',
  },
  {
    icon: WebhookIcon,
    title: 'Signed webhook delivery',
    description:
      'HMAC-SHA256 signed payloads, exponential backoff retries, dead-letter queue, one-click replay.',
  },
  {
    icon: Beaker,
    title: 'Sync test endpoint',
    description:
      'Iterate on prompts without sending email. Same execution path, no persistence, no webhook.',
  },
  {
    icon: Mail,
    title: 'Library of starter skills',
    description:
      'Flight itineraries, hotels, invoices, receipts, orders, calendar invites. Use as-is or fork.',
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="mx-auto max-w-5xl px-4 py-24 text-center sm:px-6 lg:py-32">
        <Badge variant="secondary" className="mb-4">
          MVP
        </Badge>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
          Email in. <span className="text-primary">Structured JSON</span> out.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Emailoduct turns inbound email into structured data via Claude, then
          ships it to a webhook. Define what you want extracted as a prompt.
          Bind it to an address. Forward email.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <LinkButton href="/dashboard" size="lg">
            Open dashboard
          </LinkButton>
          <LinkButton href="/dashboard/test" variant="outline" size="lg">
            Try the extractor
          </LinkButton>
        </div>
      </section>

      <section className="border-y bg-muted/50">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4">
          <div className="text-center">
            <div className="text-2xl font-bold">Email</div>
            <div className="mt-1 text-sm text-muted-foreground">in</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">Skills</div>
            <div className="mt-1 text-sm text-muted-foreground">prompts</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">Claude</div>
            <div className="mt-1 text-sm text-muted-foreground">parses</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold">Webhook</div>
            <div className="mt-1 text-sm text-muted-foreground">out</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            Everything you need to wire email into your product
          </h2>
        </div>
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="transition-colors hover:bg-muted/50"
            >
              <CardHeader>
                <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10">
                  <feature.icon className="size-5 text-primary" />
                </div>
                <CardTitle>{feature.title}</CardTitle>
                <CardDescription>{feature.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t bg-muted/50">
        <div className="mx-auto max-w-5xl px-4 py-24 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">
            Build your first extractor
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            The MVP ships with library skills for common email types. Use one,
            or write your own prompt.
          </p>
          <LinkButton href="/dashboard/skills" size="lg" className="mt-8">
            Browse skills
          </LinkButton>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-6 text-sm text-muted-foreground sm:px-6">
          <span>Emailoduct</span>
          <span>Email-in, structured-out, with Claude</span>
        </div>
      </footer>
    </div>
  );
}
