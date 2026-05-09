'use client';

import { Beaker } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import type { SkillResponse, SyncExtractResponse } from '@repo/shared';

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

const SAMPLE_FLIGHT = `Subject: Your booking confirmation - AA1234

Dear Maria,

Your flight is confirmed. Booking reference: ABCD12.

Outbound: AA1234 from JFK (Terminal 8) to OAX
Departure: 15 June 2026, 09:35 EDT
Arrival: 15 June 2026, 14:20 CDT
Seat: 12A, Economy

Total charged: $342.50 USD to card ending 4242.

Have a great trip,
American Airlines`;

interface Props {
  skills: SkillResponse[];
  initialSkillId?: string;
}

export function TestForm({ skills, initialSkillId }: Props) {
  const searchParams = useSearchParams();
  const [skillId, setSkillId] = useState<string>(
    initialSkillId ?? skills[0]?.id ?? '',
  );
  const [subject, setSubject] = useState('Your booking confirmation - AA1234');
  const [text, setText] = useState(SAMPLE_FLIGHT);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SyncExtractResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fromQuery = searchParams.get('skill');
    if (fromQuery && skills.find((s) => s.id === fromQuery)) {
      setSkillId(fromQuery);
    }
  }, [searchParams, skills]);

  async function run() {
    if (!skillId) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/proxy/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillId,
          email: { subject, text },
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setError(data?.message ?? `HTTP ${res.status}`);
        return;
      }
      setResult(data.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  }

  const selected = skills.find((s) => s.id === skillId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Test extractor</h1>
        <p className="text-sm text-muted-foreground">
          Run any skill against a sample email. Nothing is persisted, no webhook
          fires. Use this to iterate on prompts.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Input</CardTitle>
            <CardDescription>Pick a skill, paste an email.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="skill">Skill</Label>
              <select
                id="skill"
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                value={skillId}
                onChange={(e) => setSkillId(e.target.value)}
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.isLibrary ? '[Lib] ' : '[Custom] '}
                    {s.name}
                  </option>
                ))}
              </select>
              {selected?.description && (
                <p className="text-xs text-muted-foreground">
                  {selected.description}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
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
            <Button
              onClick={run}
              disabled={!skillId || running}
              className="w-full"
            >
              <Beaker className="mr-1 size-4" />
              {running ? 'Running...' : 'Run extractor'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Output</CardTitle>
            <CardDescription>Returned JSON, stats, errors.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {error && (
              <div className="rounded bg-red-500/10 p-2 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}
            {result ? (
              <>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="secondary">{result.status}</Badge>
                  {result.model && (
                    <span className="text-muted-foreground">
                      model: {result.model}
                    </span>
                  )}
                  {result.tokensIn !== null && (
                    <span className="text-muted-foreground">
                      in/out: {result.tokensIn}/{result.tokensOut ?? '-'} tok
                    </span>
                  )}
                  {result.costCents !== null && (
                    <span className="text-muted-foreground">
                      cost: {result.costCents}c
                    </span>
                  )}
                  <span className="text-muted-foreground">
                    {result.durationMs}ms
                  </span>
                </div>
                {result.error && (
                  <div className="rounded bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400">
                    {result.error}
                  </div>
                )}
                <pre className="max-h-[28rem] overflow-auto rounded-lg bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
                  {JSON.stringify(result.output, null, 2)}
                </pre>
              </>
            ) : (
              <div className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">
                Click &quot;Run extractor&quot; to see output here.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
