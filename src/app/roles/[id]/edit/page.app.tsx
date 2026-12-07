import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pickText, validateRouteIdParam } from '@features/workspace';
import { getServerAuthContext, requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { RoleWizardPage } from '@pages/RoleWizardPage.tsx';
import { WorkspacePageFrame } from '../../../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

interface EditRoleRouteProps {
  params: Promise<{ id: string }>;
}

const CLIENT_DEMO_ROLE_ID = /^role-\d{10,}$/;

export async function generateMetadata({ params }: EditRoleRouteProps): Promise<Metadata> {
  const { id } = await params;
  const validId = validateRouteIdParam(id);
  if (!validId) {
    return { title: 'Edit Rule' };
  }
  const auth = await getServerAuthContext();
  const role = auth.snapshot.roles.find((r) => r.id === validId);
  return {
    title: role ? `Edit ${pickText(role.name, 'en')}` : 'Edit Rule',
  };
}

export default async function EditRoleRoute({ params }: EditRoleRouteProps) {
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
      <RoleWizardPage editRoleId={validId} />
    </WorkspacePageFrame>
  );
}
