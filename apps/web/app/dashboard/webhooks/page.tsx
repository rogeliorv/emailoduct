import type { WebhookResponse } from '@repo/shared';

import { WebhooksList } from '@/components/webhooks/webhooks-list';
import { api } from '@/lib/api';
import { getServerAuthToken } from '@/lib/server-auth';

async function getWebhooks(): Promise<WebhookResponse[]> {
  try {
    const token = await getServerAuthToken();
    return await api.get<WebhookResponse[]>('/api/webhooks', {
      cache: 'no-store',
      token,
    });
  } catch {
    return [];
  }
}

export default async function WebhooksPage() {
  const webhooks = await getWebhooks();
  return <WebhooksList webhooks={webhooks} />;
}
