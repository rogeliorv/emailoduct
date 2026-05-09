'use client';

import { Copy, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { WebhookResponse } from '@repo/shared';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

interface Props {
  webhooks: WebhookResponse[];
}

export function WebhooksList({ webhooks }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [createdSecret, setCreatedSecret] = useState<{
    name: string;
    url: string;
    secret: string;
  } | null>(null);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/proxy/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, url }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message ?? 'Failed to create webhook');
        return;
      }
      setCreatedSecret({
        name: data.data.name,
        url: data.data.url,
        secret: data.data.secret,
      });
      setName('');
      setUrl('');
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm('Delete this webhook? Active endpoints will lose it.')) return;
    const res = await fetch(`/api/proxy/webhooks/${id}`, { method: 'DELETE' });
    if (res.ok) router.refresh();
    else alert('Failed to delete');
  }

  function copy(s: string) {
    navigator.clipboard.writeText(s).catch(() => undefined);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Webhooks</h1>
          <p className="text-sm text-muted-foreground">
            Where Emailoduct delivers extracted JSON. Each delivery is signed
            with HMAC-SHA256.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus className="mr-1 size-4" />
            New webhook
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create webhook</DialogTitle>
            </DialogHeader>
            <form onSubmit={onCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="webhook-name">Name</Label>
                <Input
                  id="webhook-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Production webhook"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhook-url">URL</Label>
                <Input
                  id="webhook-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://your-app.example.com/webhook"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Tip: try https://webhook.site to get a free temporary URL for
                  testing.
                </p>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Creating...' : 'Create webhook'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {createdSecret && (
        <Card className="border-emerald-500/50 bg-emerald-500/5">
          <CardHeader>
            <CardTitle className="text-base">Webhook created</CardTitle>
            <CardDescription>
              Copy the signing secret now. We will not show it again.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="rounded-lg border bg-background p-3 font-mono text-xs">
              {createdSecret.secret}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => copy(createdSecret.secret)}
            >
              <Copy className="mr-1 size-3" /> Copy secret
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCreatedSecret(null)}
            >
              Dismiss
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Configured</CardTitle>
          <CardDescription>
            {webhooks.length === 0
              ? 'No webhooks yet.'
              : `${webhooks.length} webhook${webhooks.length === 1 ? '' : 's'}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {webhooks.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              Add a webhook to receive extractions.
            </div>
          ) : (
            <div className="space-y-0">
              {webhooks.map((w, i) => (
                <div key={w.id}>
                  <div className="flex items-center justify-between py-3">
                    <div className="min-w-0 flex-1 pr-3">
                      <div className="text-sm font-medium">{w.name}</div>
                      <div className="truncate font-mono text-xs text-muted-foreground">
                        {w.url}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/webhooks/${w.id}`}
                        className="text-xs text-primary hover:underline"
                      >
                        Deliveries
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDelete(w.id)}
                        aria-label="Delete"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  {i < webhooks.length - 1 && <Separator />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
