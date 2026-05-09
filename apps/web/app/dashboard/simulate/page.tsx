import type { EndpointResponse } from '@repo/shared';

import { SimulateForm } from '@/components/simulate/simulate-form';
import { api } from '@/lib/api';
import { getServerAuthToken } from '@/lib/server-auth';

async function getEndpoints(): Promise<EndpointResponse[]> {
  try {
    const token = await getServerAuthToken();
    return await api.get<EndpointResponse[]>('/api/endpoints', {
      cache: 'no-store',
      token,
    });
  } catch {
    return [];
  }
}

export default async function SimulatePage() {
  const endpoints = await getEndpoints();
  return <SimulateForm endpoints={endpoints} />;
}
