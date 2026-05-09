import { notFound } from 'next/navigation';

import type { EmailResponse } from '@repo/shared';

import { EmailDetail } from '@/components/emails/email-detail';
import { api } from '@/lib/api';
import { getServerAuthToken } from '@/lib/server-auth';

export default async function EmailDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let email: EmailResponse | null = null;
  try {
    const token = await getServerAuthToken();
    email = await api.get<EmailResponse>(`/api/emails/${id}`, {
      cache: 'no-store',
      token,
    });
  } catch {
    email = null;
  }
  if (!email) notFound();
  return <EmailDetail email={email} />;
}
