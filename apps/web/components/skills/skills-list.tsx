'use client';

import { Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { SkillResponse } from '@repo/shared';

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
import { Textarea } from '@/components/ui/textarea';

interface Props {
  skills: SkillResponse[];
}

export function SkillsList({ skills }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [prompt, setPrompt] = useState('');

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/proxy/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, prompt }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message ?? 'Failed to create skill');
        return;
      }
      setOpen(false);
      setName('');
      setDescription('');
      setPrompt('');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm('Delete this skill? Endpoints using it will lose it.')) return;
    const res = await fetch(`/api/proxy/skills/${id}`, { method: 'DELETE' });
    if (res.ok) router.refresh();
    else alert('Failed to delete');
  }

  const library = skills.filter((s) => s.isLibrary);
  const custom = skills.filter((s) => !s.isLibrary);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Skills</h1>
          <p className="text-sm text-muted-foreground">
            A skill is a prompt. Bind one or more to an endpoint to extract
            structured data from incoming email.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus className="mr-1 size-4" />
            New skill
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create skill</DialogTitle>
            </DialogHeader>
            <form onSubmit={onCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Purchase order"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What this skill extracts"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prompt">Prompt</Label>
                <Textarea
                  id="prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={12}
                  className="font-mono text-xs"
                  placeholder={
                    'Extract X from the email and return a JSON object with fields:\n- field_a (string)\n- field_b (number)\n...'
                  }
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Tip: tell the model to return ONLY a JSON object. The
                  platform&apos;s system prompt already says this, so a focused
                  field list is enough.
                </p>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Creating...' : 'Create skill'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Custom skills</CardTitle>
          <CardDescription>
            {custom.length === 0
              ? 'No custom skills yet. Create one or use a library skill.'
              : 'Owned by your workspace, editable.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {custom.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">
              Click &quot;New skill&quot; to add one.
            </div>
          ) : (
            <div className="space-y-0">
              {custom.map((s, i) => (
                <div key={s.id}>
                  <div className="flex items-center justify-between py-3">
                    <div className="min-w-0 flex-1 pr-3">
                      <Link
                        href={`/dashboard/skills/${s.id}`}
                        className="text-sm font-medium hover:underline"
                      >
                        {s.name}
                      </Link>
                      {s.description && (
                        <div className="truncate text-xs text-muted-foreground">
                          {s.description}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">
                        Custom
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onDelete(s.id)}
                        aria-label="Delete"
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  {i < custom.length - 1 && <Separator />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Library skills</CardTitle>
          <CardDescription>
            Built into Emailoduct. Read-only. Bind them directly to an endpoint
            or copy the prompt to start a custom skill.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-0">
            {library.map((s, i) => (
              <div key={s.id}>
                <div className="flex items-center justify-between py-3">
                  <div className="min-w-0 flex-1 pr-3">
                    <Link
                      href={`/dashboard/skills/${s.id}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {s.name}
                    </Link>
                    <div className="truncate text-xs text-muted-foreground">
                      {s.description}
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    Library
                  </Badge>
                </div>
                {i < library.length - 1 && <Separator />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
