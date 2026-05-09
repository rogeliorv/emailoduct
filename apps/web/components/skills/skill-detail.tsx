'use client';

import { ArrowLeft, Save } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export function SkillDetail({ skill }: { skill: SkillResponse }) {
  const router = useRouter();
  const [name, setName] = useState(skill.name);
  const [description, setDescription] = useState(skill.description);
  const [prompt, setPrompt] = useState(skill.prompt);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/proxy/skills/${skill.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, prompt }),
      });
      if (res.ok) {
        setMessage('Saved');
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        setMessage(data?.message ?? 'Save failed');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/skills"
          className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 size-3" />
          Back to skills
        </Link>
        <div className="mt-1 flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{skill.name}</h1>
          <Badge variant={skill.isLibrary ? 'outline' : 'secondary'}>
            {skill.isLibrary ? 'Library' : 'Custom'}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {skill.isLibrary
            ? 'Library skills are read-only. Copy the prompt to start a custom skill.'
            : 'Edit prompt and metadata. New versions are created on save.'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Definition</CardTitle>
          <CardDescription>
            The platform always wraps your prompt with a system prefix that
            requires JSON output.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={skill.isLibrary}
            />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={skill.isLibrary}
            />
          </div>
          <div className="space-y-2">
            <Label>Prompt</Label>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={20}
              className="font-mono text-xs"
              disabled={skill.isLibrary}
            />
          </div>
          {!skill.isLibrary && (
            <div className="flex items-center justify-end gap-2">
              {message && (
                <span className="text-xs text-muted-foreground">{message}</span>
              )}
              <Button onClick={onSave} disabled={saving}>
                <Save className="mr-1 size-4" />
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Try it</CardTitle>
          <CardDescription>
            Run this skill against a sample email without persisting anything.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href={`/dashboard/test?skill=${skill.id}`}
            className="text-sm text-primary hover:underline"
          >
            Open in Test extractor →
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
