import { NextResponse } from 'next/server';
import { getServerEnv } from '@core/server.ts';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse> {
  const serverEnv = getServerEnv();
  return NextResponse.json(
    {
      status: 'ok',
      service: 'on-premise-ai-control-plane',
      mode: serverEnv.DATA_SOURCE,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
