import type { Metadata } from 'next';
import { validateRouteTabParam } from '@features/workspace';
import { requireServerSession } from '@features/workspace/server.ts';
import { KeysPage } from '@pages/KeysPage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Keys',
  description: 'Create, inspect, and revoke personal API keys and view quick-start client integration guides.',
};

interface KeysRouteProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function KeysRoute({ searchParams }: KeysRouteProps) {
  await requireServerSession();
  const resolved = await searchParams;
  const rawTab = Array.isArray(resolved.tab) ? resolved.tab[0] : resolved.tab;
  const tab = validateRouteTabParam(rawTab);

  return (
    <WorkspacePageFrame>
      <KeysPage initialTab={tab} />
    </WorkspacePageFrame>
  );
}
