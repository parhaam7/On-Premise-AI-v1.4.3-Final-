import type { Metadata } from 'next';
import { validateRouteIdParam } from '@features/workspace';
import { requireServerSession } from '@features/workspace/server.ts';
import { UsagePage } from '@pages/UsagePage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Usage',
  description: 'Inspect real-time token consumption, spend analytics, request logs, and top consumers.',
};

interface UsageRouteProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function UsageRoute({ searchParams }: UsageRouteProps) {
  await requireServerSession();
  const resolved = await searchParams;
  const rawId = Array.isArray(resolved.id) ? resolved.id[0] : resolved.id;
  const keyId = validateRouteIdParam(rawId);

  return (
    <WorkspacePageFrame>
      <UsagePage initialKeyId={keyId ?? undefined} />
    </WorkspacePageFrame>
  );
}
