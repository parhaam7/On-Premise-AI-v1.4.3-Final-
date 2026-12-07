import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pickText, validateRouteIdParam } from '@features/workspace';
import { getServerAuthContext, requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { UserDetailPage } from '@pages/UserDetailPage.tsx';
import { WorkspacePageFrame } from '../../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

interface UserDetailRouteProps {
  params: Promise<{ id: string }>;
}

const CLIENT_DEMO_USER_ID = /^u-\d{10,}$/;

export async function generateMetadata({ params }: UserDetailRouteProps): Promise<Metadata> {
  const { id } = await params;
  const validId = validateRouteIdParam(id);
  if (!validId) {
    return { title: 'User Not Found' };
  }
  const auth = await getServerAuthContext();
  const user = auth.snapshot.users.find((u) => u.id === validId);
  if (!user) {
    return { title: 'User Details' };
  }
  const userName = pickText(user.name, 'en');
  return {
    title: userName,
    description: `API keys, usage analytics, assigned rules, and wallet ledger for ${userName}.`,
  };
}

export default async function UserDetailRoute({ params }: UserDetailRouteProps) {
  const auth = await requireManagerOrAdminSession('/');
  const { id } = await params;
  const validId = validateRouteIdParam(id);
  if (!validId) {
    notFound();
  }

  const existsOnServer = auth.snapshot.users.some((u) => u.id === validId);
  const isClientCreatedMockId = auth.dataSource === 'mock' && CLIENT_DEMO_USER_ID.test(validId);
  if (!existsOnServer && !isClientCreatedMockId) {
    notFound();
  }

  return (
    <WorkspacePageFrame>
      <UserDetailPage userId={validId} />
    </WorkspacePageFrame>
  );
}
