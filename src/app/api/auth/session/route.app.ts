import { NextResponse } from 'next/server';
import { getServerAuthContext } from '@features/workspace/server.ts';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export async function GET(): Promise<NextResponse> {
  const auth = await getServerAuthContext();
  return NextResponse.json(
    {
      authenticated: Boolean(auth.currentUser),
      user: auth.currentUser ? { ...auth.currentUser, password: '' } : null,
      mode: auth.dataSource,
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
