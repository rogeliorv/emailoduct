import Link from 'next/link';

import type { EmailResponse } from '@repo/shared';

import { Badge } from '@/components/ui/badge';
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

async function getEmails(): Promise<EmailResponse[]> {
  try {
    const token = await getServerAuthToken();
    return await api.get<EmailResponse[]>('/api/emails', {
      cache: 'no-store',
      token,
    });
  } catch {
    return [];
  }
}

export default async function EmailsPage() {
  const emails = await getEmails();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Emails</h1>
        <p className="text-sm text-muted-foreground">
          Received emails and the extractions Emailoduct produced from them.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent</CardTitle>
          <CardDescription>
            {emails.length === 0
              ? 'No emails yet. Send a test from "Send test email".'
              : `Latest ${emails.length} message${emails.length === 1 ? '' : 's'}.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {emails.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-muted/40 p-6 text-center">
              <Link
                href="/dashboard/simulate"
                className="text-sm text-primary hover:underline"
              >
                Send a test email →
              </Link>
            </div>
          ) : (
            <div className="space-y-0">
              {emails.map((email, i) => (
                <div key={email.id}>
                  <Link
                    href={`/dashboard/emails/${email.id}`}
                    className="flex items-center justify-between rounded-lg py-3 transition-colors hover:bg-muted/50"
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
                      <Badge variant="secondary" className="text-[10px]">
                        {email.extractions.length} extraction
                        {email.extractions.length === 1 ? '' : 's'}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(email.receivedAt).toLocaleString()}
                      </span>
                    </div>
                  </Link>
                  {i < emails.length - 1 && <Separator />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
