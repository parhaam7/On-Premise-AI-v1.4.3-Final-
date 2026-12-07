import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pickText, validateRouteIdParam } from '@features/workspace';
import { getServerAuthContext, requireManagerOrAdminSession } from '@features/workspace/server.ts';
import { ModelDetailPage } from '@pages/ModelDetailPage.tsx';
import { WorkspacePageFrame } from '../../providers/WorkspacePageFrame.tsx';

export const dynamic = 'force-dynamic';

interface ModelDetailRouteProps {
  params: Promise<{ id: string }>;
}

const CLIENT_DEMO_SOURCE_ID = /^src-\d{10,}$/;

export async function generateMetadata({ params }: ModelDetailRouteProps): Promise<Metadata> {
  const { id } = await params;
  const validId = validateRouteIdParam(id);
  if (!validId) {
    return { title: 'Model Source Not Found' };
  }
  const auth = await getServerAuthContext();
  const source = auth.snapshot.sources.find((s) => s.id === validId);
  if (!source) {
    return { title: 'Model Source Details' };
  }
  const sourceName = pickText(source.name, 'en');
  return {
    title: sourceName,
    description: `Endpoint telemetry, models catalog, and rate limits for ${sourceName}.`,
  };
}

export default async function ModelDetailRoute({ params }: ModelDetailRouteProps) {
  const auth = await requireManagerOrAdminSession('/my-models');
  const { id } = await params;
  const validId = validateRouteIdParam(id);
  if (!validId) {
    notFound();
  }

  const existsOnServer = auth.snapshot.sources.some((s) => s.id === validId);
  const isClientCreatedMockId = auth.dataSource === 'mock' && CLIENT_DEMO_SOURCE_ID.test(validId);
  if (!existsOnServer && !isClientCreatedMockId) {
    notFound();
  }

  return (
    <WorkspacePageFrame>
      <ModelDetailPage sourceId={validId} />
    </WorkspacePageFrame>
  );
}
