import type { Metadata } from 'next';
import { requireServerSession } from '@features/workspace/server.ts';
import { MyModelsPage } from '@pages/MyModelsPage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Models',
  description: 'Explore AI models available to your account, pricing tiers, and API identifiers.',
};

export default async function MyModelsRoute() {
  await requireServerSession();
  return (
    <WorkspacePageFrame>
      <MyModelsPage />
    </WorkspacePageFrame>
  );
}
