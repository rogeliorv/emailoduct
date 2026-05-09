import type {
  EndpointResponse,
  SkillResponse,
  WebhookResponse,
} from '@repo/shared';

import { EndpointsList } from '@/components/endpoints/endpoints-list';
import { api } from '@/lib/api';
import { getServerAuthToken } from '@/lib/server-auth';

async function getAll() {
  const token = await getServerAuthToken();
  const opts = { cache: 'no-store' as const, token };
  const [endpoints, skills, webhooks] = await Promise.all([
    api.get<EndpointResponse[]>('/api/endpoints', opts).catch(() => []),
    api.get<SkillResponse[]>('/api/skills', opts).catch(() => []),
    api.get<WebhookResponse[]>('/api/webhooks', opts).catch(() => []),
  ]);
  return { endpoints, skills, webhooks };
}

export default async function EndpointsPage() {
  const { endpoints, skills, webhooks } = await getAll();
  return (
    <EndpointsList endpoints={endpoints} skills={skills} webhooks={webhooks} />
  );
}
