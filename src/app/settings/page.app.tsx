import type { Metadata } from 'next';
import { requireAdminSession } from '@features/workspace/server.ts';
import { SettingsPage } from '@pages/SettingsPage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Configure gateway endpoints, SSO providers, backup/restore, and enterprise governance defaults.',
};

export default async function SettingsRoute() {
  await requireAdminSession('/');
  return (
    <WorkspacePageFrame>
      <SettingsPage />
    </WorkspacePageFrame>
  );
}
