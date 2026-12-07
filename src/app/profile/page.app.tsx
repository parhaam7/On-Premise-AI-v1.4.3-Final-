import type { Metadata } from 'next';
import { requireServerSession } from '@features/workspace/server.ts';
import { ProfilePage } from '@pages/ProfilePage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Account',
  description: 'Manage your display name, language preferences, and password credentials.',
};

export default async function ProfileRoute() {
  await requireServerSession();
  return (
    <WorkspacePageFrame>
      <ProfilePage />
    </WorkspacePageFrame>
  );
}
