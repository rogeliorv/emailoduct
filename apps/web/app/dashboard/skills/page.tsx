import type { SkillResponse } from '@repo/shared';

import { SkillsList } from '@/components/skills/skills-list';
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

export default async function SkillsPage() {
  const skills = await getSkills();
  return <SkillsList skills={skills} />;
}
