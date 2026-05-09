import type { SkillResponse } from '@repo/shared';

import { TestForm } from '@/components/test/test-form';
import { api } from '@/lib/api';
import { getServerAuthToken } from '@/lib/server-auth';

async function getSkills(): Promise<SkillResponse[]> {
  try {
    const token = await getServerAuthToken();
    return await api.get<SkillResponse[]>('/api/skills', {
      cache: 'no-store',
      token,
    });
  } catch {
    return [];
  }
}

export default async function TestPage() {
  const skills = await getSkills();
  return <TestForm skills={skills} />;
}
