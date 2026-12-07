import type { Metadata } from 'next';
import { requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { RolesPage } from '@pages/RolesPage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Rules',
  description: 'Manage access rules, spend budgets, schedules, and priority tiers across models and teams.',
};

export default async function RolesRoute() {
  await requireManagerOrAdminSession('/my-rules');
  return (
    <WorkspacePageFrame>
      <RolesPage />
    </WorkspacePageFrame>
  );
}
