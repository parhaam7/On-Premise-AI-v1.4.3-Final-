import type { Metadata } from 'next';
import { requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { AuditPage } from '@pages/AuditPage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Activity Log',
  description: 'Review security audit events, authentication logs, and administrative governance changes.',
};

export default async function AuditRoute() {
  await requireManagerOrAdminSession('/');
  return (
    <WorkspacePageFrame>
      <AuditPage />
    </WorkspacePageFrame>
  );
}
