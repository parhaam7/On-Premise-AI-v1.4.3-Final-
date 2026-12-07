import type { Metadata } from 'next';
import { requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { RoleWizardPage } from '@pages/RoleWizardPage.tsx';
import { WorkspacePageFrame } from '../../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create Rule',
  description: 'Guided rule wizard for configuring model access, budgets, schedules, and member priorities.',
};

export default async function NewRoleRoute() {
  await requireManagerOrAdminSession('/my-rules');
  return (
    <WorkspacePageFrame>
      <RoleWizardPage />
    </WorkspacePageFrame>
  );
}
