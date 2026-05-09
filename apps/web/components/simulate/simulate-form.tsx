'use client';

import { Send } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { EndpointResponse } from '@repo/shared';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const SAMPLE_INVOICE = `Hello,

Your AWS invoice for May 2026 is now available.

Invoice number: 9842-AWS-MAY26
Issue date: 2026-05-01
Due date: 2026-05-31
Currency: USD

Line items:
- EC2 (m6i.large) - 720 hours - $0.0960/hr - $69.12
- S3 storage - 1.2 TB-month - $0.023/GB - $28.27
- CloudWatch - included
- Data transfer out - 18 GB - $0.09/GB - $1.62

Subtotal: $99.01
Tax: $7.92
Total: $106.93

Payment method: card ending 4242 will be charged on the due date.

- AWS`;

interface Props {
  endpoints: EndpointResponse[];
}

export function SimulateForm({ endpoints }: Props) {
  const router = useRouter();
  const [endpointId, setEndpointId] = useState<string>(endpoints[0]?.id ?? '');
  const [from, setFrom] = useState('billing@aws.amazon.com');
  const [subject, setSubject] = useState('Your AWS invoice for May 2026');
  const [text, setText] = useState(SAMPLE_INVOICE);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    emailId: string;
    address: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    const endpoint = endpoints.find((e) => e.id === endpointId);
    if (!endpoint) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/proxy/inbound', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from,
          to: endpoint.address,
          subject,
          text,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setError(data?.message ?? `HTTP ${res.status}`);
        return;
      }
      setResult({ emailId: data.data.emailId, address: endpoint.address });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (endpoints.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Send test email</h1>
        </div>
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            You don&apos;t have any endpoints yet.{' '}
            <Link
              href="/dashboard/endpoints"
              className="text-primary hover:underline"
            >
              Create one
            </Link>{' '}
            first.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Send test email</h1>
        <p className="text-sm text-muted-foreground">
          Simulates an inbound email. Production deployments would receive this
          via MX records; in dev we POST it directly.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Compose</CardTitle>
          <CardDescription>
            Pick a destination endpoint, paste an email, click send.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="endpoint">Send to</Label>
            <select
              id="endpoint"
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              value={endpointId}
              onChange={(e) => setEndpointId(e.target.value)}
            >
              {endpoints.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.address} ({e.skillIds.length} skill
                  {e.skillIds.length === 1 ? '' : 's'})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="from">From</Label>
              <Input
                id="from"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="text">Body</Label>
            <Textarea
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={16}
              className="font-mono text-xs"
            />
          </div>
          {error && <div className="text-sm text-destructive">{error}</div>}
          {result && (
            <div className="rounded-lg border border-emerald-500/50 bg-emerald-500/5 p-3 text-sm">
              Email accepted at{' '}
              <code className="font-mono">{result.address}</code>.{' '}
              <Link
                href={`/dashboard/emails/${result.emailId}`}
                className="text-primary hover:underline"
              >
                View extractions →
              </Link>
            </div>
          )}
          <Button onClick={send} disabled={busy} className="w-full">
            <Send className="mr-1 size-4" />
            {busy ? 'Sending...' : 'Send email'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
