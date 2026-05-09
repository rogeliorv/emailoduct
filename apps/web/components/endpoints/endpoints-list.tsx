'use client';

import { Copy, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type {
  EndpointResponse,
  SkillResponse,
  WebhookResponse,
} from '@repo/shared';

import { Badge } from '@/components/ui/badge';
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
  endpoints: EndpointResponse[];
  skills: SkillResponse[];
  webhooks: WebhookResponse[];
}

export function EndpointsList({ endpoints, skills, webhooks }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prefix, setPrefix] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<Set<string>>(new Set());
  const [webhookId, setWebhookId] = useState<string>('');

  function toggleSkill(id: string) {
    const next = new Set(selectedSkills);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedSkills(next);
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/proxy/endpoints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prefix,
          skillIds: Array.from(selectedSkills),
          webhookId: webhookId || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message ?? 'Failed to create endpoint');
        return;
      }
      setOpen(false);
      setPrefix('');
      setSelectedSkills(new Set());
      setWebhookId('');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm('Delete this endpoint? Future emails to it will be rejected.'))
      return;
    const res = await fetch(`/api/proxy/endpoints/${id}`, { method: 'DELETE' });
    if (res.ok) router.refresh();
    else alert('Failed to delete');
  }

  function copy(s: string) {
    navigator.clipboard.writeText(s).catch(() => undefined);
  }

  function skillNamesFor(ids: string[]): string[] {
    return ids.map((id) => skills.find((s) => s.id === id)?.name ?? id);
  }

  function webhookFor(id: string | null): string {
    if (!id) return '(no webhook)';
    return webhooks.find((w) => w.id === id)?.name ?? '(deleted webhook)';
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Endpoints</h1>
          <p className="text-sm text-muted-foreground">
            An endpoint is an inbound address bound to one or more skills and a
            webhook.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus className="mr-1 size-4" />
            New endpoint
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Create endpoint</DialogTitle>
            </DialogHeader>
            <form onSubmit={onCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="prefix">Address prefix</Label>
                <Input
                  id="prefix"
                  value={prefix}
                  onChange={(e) =>
                    setPrefix(
                      e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                    )
                  }
                  placeholder="e.g. invoices"
                  pattern="[a-z0-9][a-z0-9-]*[a-z0-9]"
                  minLength={2}
                  maxLength={40}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  lowercase letters, digits, dashes
                </p>
              </div>
              <div className="space-y-2">
                <Label>Skills</Label>
                <div className="rounded-lg border p-2">
                  {skills.length === 0 ? (
                    <p className="p-2 text-xs text-muted-foreground">
                      No skills yet. Create one first.
                    </p>
                  ) : (
                    <div className="max-h-64 space-y-1 overflow-y-auto">
                      {skills.map((s) => (
                        <label
                          key={s.id}
                          className="flex cursor-pointer items-start gap-2 rounded-md p-1 hover:bg-muted/50"
                        >
                          <input
                            type="checkbox"
                            checked={selectedSkills.has(s.id)}
                            onChange={() => toggleSkill(s.id)}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-medium">
                                {s.name}
                              </span>
                              <Badge
                                variant={s.isLibrary ? 'outline' : 'secondary'}
                                className="text-[10px]"
                              >
                                {s.isLibrary ? 'Library' : 'Custom'}
                              </Badge>
                            </div>
                            {s.description && (
                              <div className="truncate text-xs text-muted-foreground">
                                {s.description}
                              </div>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Each selected skill runs once per inbound email.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhook">Webhook (optional)</Label>
                <select
                  id="webhook"
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  value={webhookId}
                  onChange={(e) => setWebhookId(e.target.value)}
                >
                  <option value="">No webhook (extractions saved only)</option>
                  {webhooks.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} - {w.url}
                    </option>
                  ))}
                </select>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button
                type="submit"
                className="w-full"
                disabled={loading || selectedSkills.size === 0}
              >
                {loading ? 'Creating...' : 'Create endpoint'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configured</CardTitle>
          <CardDescription>
            {endpoints.length === 0
              ? 'No endpoints yet.'
              : `${endpoints.length} endpoint${endpoints.length === 1 ? '' : 's'}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {endpoints.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              Create an endpoint to start receiving email.
            </div>
          ) : (
            <div className="space-y-0">
              {endpoints.map((e, i) => (
                <div key={e.id}>
                  <div className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">
                          {e.address}
                        </code>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Copy"
                          onClick={() => copy(e.address)}
                        >
                          <Copy className="size-3" />
                        </Button>
                        {!e.active && (
                          <Badge variant="secondary" className="text-[10px]">
                            inactive
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {skillNamesFor(e.skillIds).map((n) => (
                          <Badge
                            key={n}
                            variant="outline"
                            className="text-[10px]"
                          >
                            {n}
                          </Badge>
                        ))}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        → {webhookFor(e.webhookId)}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete"
                      onClick={() => onDelete(e.id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                  {i < endpoints.length - 1 && <Separator />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
