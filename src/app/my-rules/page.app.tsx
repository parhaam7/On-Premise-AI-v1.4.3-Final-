import type { Metadata } from 'next';
import { requireServerSession } from '@features/workspace/server.ts';
import { MyRulesPage } from '@pages/MyRulesPage.tsx';
import { WorkspacePageFrame } from '../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Rules',
  description: 'View active governance rules, rate limits, budgets, and schedules assigned to your account.',
};

export default async function MyRulesRoute() {
  await requireServerSession();
  return (
    <WorkspacePageFrame>
      <MyRulesPage />
    </WorkspacePageFrame>
  );
}
