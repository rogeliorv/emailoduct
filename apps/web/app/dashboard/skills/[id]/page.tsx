import { notFound } from 'next/navigation';

import type { SkillResponse } from '@repo/shared';

import { SkillDetail } from '@/components/skills/skill-detail';
import { api } from '@/lib/api';
import { getServerAuthToken } from '@/lib/server-auth';

export default async function SkillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let skill: SkillResponse | null = null;
  try {
    const token = await getServerAuthToken();
    skill = await api.get<SkillResponse>(`/api/skills/${id}`, {
      cache: 'no-store',
      token,
    });
  } catch {
    skill = null;
  }
  if (!skill) notFound();
  return <SkillDetail skill={skill} />;
}
