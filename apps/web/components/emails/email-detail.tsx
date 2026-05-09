'use client';

import { ArrowLeft, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { EmailResponse } from '@repo/shared';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const STATUS_COLOR: Record<string, string> = {
  ok: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  parse_error: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  llm_error: 'bg-red-500/15 text-red-700 dark:text-red-400',
};

export function EmailDetail({ email }: { email: EmailResponse }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function reprocess() {
    setBusy(true);
    try {
      const res = await fetch(`/api/proxy/emails/${email.id}/reprocess`, {
        method: 'POST',
      });
      if (res.ok) router.refresh();
      else alert('Reprocess failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            href="/dashboard/emails"
            className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-1 size-3" />
            Back to emails
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            {email.subject || '(no subject)'}
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            From <span className="font-mono">{email.fromAddr}</span> →{' '}
            <span className="font-mono">{email.toAddr}</span> ·{' '}
            {new Date(email.receivedAt).toLocaleString()}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={reprocess} disabled={busy}>
          <RefreshCw className="mr-1 size-3" />
          {busy ? 'Reprocessing...' : 'Reprocess'}
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Email body</CardTitle>
            <CardDescription>Plain text after normalization.</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="max-h-96 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
              {email.text || '(empty)'}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Extractions</CardTitle>
            <CardDescription>
              {email.extractions.length === 0
                ? 'No extractions for this email.'
                : `${email.extractions.length} skill run${email.extractions.length === 1 ? '' : 's'}.`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {email.extractions.map((e) => (
              <div key={e.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{e.skillName}</div>
                  <Badge className={STATUS_COLOR[e.status]} variant="secondary">
                    {e.status}
                  </Badge>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {e.model && <span>model: {e.model}</span>}
                  {e.tokensIn !== null && (
                    <span>
                      in/out: {e.tokensIn}/{e.tokensOut ?? '-'} tok
                    </span>
                  )}
                  {e.costCents !== null && <span>cost: {e.costCents}c</span>}
                  {e.durationMs !== null && <span>{e.durationMs}ms</span>}
                </div>
                {e.error && (
                  <div className="mt-2 rounded bg-red-500/10 p-2 text-xs text-red-600 dark:text-red-400">
                    {e.error}
                  </div>
                )}
                <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-muted p-2 font-mono text-[11px] whitespace-pre-wrap">
                  {JSON.stringify(e.output, null, 2)}
                </pre>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
