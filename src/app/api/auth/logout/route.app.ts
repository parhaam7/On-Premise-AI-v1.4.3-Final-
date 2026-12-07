import { NextResponse } from 'next/server';
import { API_ENDPOINTS, createHttpClient } from '@core/index.ts';
import { clearServerSessionCookie, getServerEnv } from '@core/server.ts';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export async function POST(): Promise<NextResponse> {
  const serverEnv = getServerEnv();

  if (serverEnv.DATA_SOURCE === 'api') {
    try {
      const http = createHttpClient({
        baseUrl: serverEnv.API_BASE_URL,
        timeoutMs: serverEnv.API_TIMEOUT_MS,
      });
      await http.post(API_ENDPOINTS.auth.logout, undefined, { cache: 'no-store' });
    } catch {
      // Proceed with clearing the local HttpOnly session cookie even if upstream logout fails
    }
  }

  await clearServerSessionCookie();
  return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
}
