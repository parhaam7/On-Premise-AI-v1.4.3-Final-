import type { Metadata } from 'next';
import { requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { ModelsPage } from '@pages/ModelsPage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Models',
  description: 'Manage cloud provider gateways, local GPU model clusters, and capacity calibration.',
};

export default async function ModelsRoute() {
  await requireManagerOrAdminSession('/my-models');
  return (
    <WorkspacePageFrame>
      <ModelsPage />
    </WorkspacePageFrame>
  );
}
