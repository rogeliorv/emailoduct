import { notFound } from 'next/navigation';

import type { DeliveryResponse, WebhookResponse } from '@repo/shared';

import { DeliveriesList } from '@/components/webhooks/deliveries-list';
import { api } from '@/lib/api';
import { getServerAuthToken } from '@/lib/server-auth';

export default async function WebhookDeliveriesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const token = await getServerAuthToken();
  const opts = { cache: 'no-store' as const, token };
  let webhook: WebhookResponse | null = null;
  let deliveries: DeliveryResponse[] = [];

  try {
    const all = await api.get<WebhookResponse[]>('/api/webhooks', opts);
    webhook = all.find((w) => w.id === id) ?? null;
    if (webhook) {
      deliveries = await api
        .get<DeliveryResponse[]>(`/api/webhooks/${id}/deliveries`, opts)
        .catch(() => []);
    }
  } catch {
    webhook = null;
  }

  if (!webhook) notFound();

  return (
    <DeliveriesList
      webhookId={webhook.id}
      webhookName={webhook.name}
      webhookUrl={webhook.url}
      deliveries={deliveries}
    />
  );
}
