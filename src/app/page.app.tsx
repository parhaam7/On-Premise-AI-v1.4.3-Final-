import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { resolveLegacyQueryRedirect } from '@features/workspace';
import { requireServerSession } from '@features/workspace/server.ts';
import { DashboardPage } from '@pages/DashboardPage.tsx';
import { WorkspacePageFrame } from './providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Real-time enterprise AI workspace overview, spend analytics, and active user presence.',
};

interface DashboardRouteProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DashboardRoute({ searchParams }: DashboardRouteProps) {
  await requireServerSession();

  const resolvedSearchParams = await searchParams;
  const legacyRedirect = resolveLegacyQueryRedirect(resolvedSearchParams);
  if (legacyRedirect) {
    redirect(legacyRedirect);
  }

  return (
    <WorkspacePageFrame>
      <DashboardPage />
    </WorkspacePageFrame>
  );
}
