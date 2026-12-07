import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pickText, validateRouteIdParam } from '@features/workspace';
import { getServerAuthContext, requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { RoleDetailPage } from '@pages/RoleDetailPage.tsx';
import { WorkspacePageFrame } from '../../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

interface RoleDetailRouteProps {
  params: Promise<{ id: string }>;
}

const CLIENT_DEMO_ROLE_ID = /^role-\d{10,}$/;

export async function generateMetadata({ params }: RoleDetailRouteProps): Promise<Metadata> {
  const { id } = await params;
  const validId = validateRouteIdParam(id);
  if (!validId) {
    return { title: 'Rule Not Found' };
  }
  const auth = await getServerAuthContext();
  const role = auth.snapshot.roles.find((r) => r.id === validId);
  if (!role) {
    return { title: 'Rule Details' };
  }
  const roleName = pickText(role.name, 'en');
  return {
    title: roleName,
    description: `Governance rule configuration, budgets, and assigned members for ${roleName}.`,
  };
}

export default async function RoleDetailRoute({ params }: RoleDetailRouteProps) {
  const auth = await requireManagerOrAdminSession('/my-rules');
  const { id } = await params;
  const validId = validateRouteIdParam(id);
  if (!validId) {
    notFound();
  }

  const existsOnServer = auth.snapshot.roles.some((r) => r.id === validId);
  const isClientCreatedMockId = auth.dataSource === 'mock' && CLIENT_DEMO_ROLE_ID.test(validId);
  if (!existsOnServer && !isClientCreatedMockId) {
    notFound();
  }

  return (
    <WorkspacePageFrame>
      <RoleDetailPage roleId={validId} />
    </WorkspacePageFrame>
  );
}
