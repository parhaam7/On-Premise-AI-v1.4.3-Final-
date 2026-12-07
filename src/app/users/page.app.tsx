import type { Metadata } from 'next';
import { requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { UsersPage } from '@pages/UsersPage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Users',
  description: 'Manage organization accounts, groups, presence status, and access privileges.',
};

export default async function UsersRoute() {
  await requireManagerOrAdminSession('/');
  return (
    <WorkspacePageFrame>
      <UsersPage />
    </WorkspacePageFrame>
  );
}
