'use client';

import { ArrowLeft, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { DeliveryResponse } from '@repo/shared';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface Props {
  webhookId: string;
  webhookName: string;
  webhookUrl: string;
  deliveries: DeliveryResponse[];
}

const STATUS_COLOR: Record<DeliveryResponse['status'], string> = {
  success: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  failed: 'bg-orange-500/15 text-orange-700 dark:text-orange-400',
  dead_letter: 'bg-red-500/15 text-red-700 dark:text-red-400',
};

export function DeliveriesList({
  webhookId,
  webhookName,
  webhookUrl,
  deliveries,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function replay(id: string) {
    setBusy(id);
    try {
      const res = await fetch(`/api/proxy/deliveries/${id}/replay`, {
        method: 'POST',
      });
      if (res.ok) router.refresh();
      else alert('Replay failed');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/webhooks"
          className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 size-3" />
          Back to webhooks
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          {webhookName}
        </h1>
        <p className="font-mono text-xs text-muted-foreground">{webhookUrl}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Deliveries</CardTitle>
          <CardDescription>
            {deliveries.length === 0
              ? `Webhook ${webhookId} has no deliveries yet.`
              : 'Last 100 attempts, newest first.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {deliveries.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              No deliveries yet. Send a test email to trigger one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b">
                    <th className="px-2 py-2 text-left font-medium">Status</th>
                    <th className="px-2 py-2 text-left font-medium">Code</th>
                    <th className="px-2 py-2 text-left font-medium">Attempt</th>
                    <th className="px-2 py-2 text-left font-medium">Sent</th>
                    <th className="px-2 py-2 text-left font-medium">
                      Next retry
                    </th>
                    <th className="px-2 py-2 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((d) => (
                    <tr key={d.id} className="border-b last:border-0">
                      <td className="px-2 py-2">
                        <Badge
                          className={STATUS_COLOR[d.status]}
                          variant="secondary"
                        >
                          {d.status}
                        </Badge>
                      </td>
                      <td className="px-2 py-2 font-mono text-xs">
                        {d.statusCode ?? '-'}
                      </td>
                      <td className="px-2 py-2 text-xs">{d.attempt}</td>
                      <td className="px-2 py-2 text-xs text-muted-foreground">
                        {d.sentAt ? new Date(d.sentAt).toLocaleString() : '-'}
                      </td>
                      <td className="px-2 py-2 text-xs text-muted-foreground">
                        {d.nextRetryAt
                          ? new Date(d.nextRetryAt).toLocaleString()
                          : '-'}
                      </td>
                      <td className="px-2 py-2 text-right">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => replay(d.id)}
                          disabled={busy === d.id}
                        >
                          <RotateCcw className="mr-1 size-3" />
                          Replay
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
