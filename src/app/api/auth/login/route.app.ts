import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createHttpClient,
  createInMemoryAuthTokenProvider,
  normalizeUnknownError,
} from '@core/index.ts';
import { getServerEnv, setServerSessionCookie } from '@core/server.ts';
import { createHttpRepositories, createSeedDatabase } from '@features/workspace';

export const dynamic = 'force-dynamic';

const loginRequestSchema = z.object({
  email: z.string().trim().email(),
  password: z.string(),
  method: z.enum(['password', 'keycloak', 'saml', 'oidc', 'emailOAuth']).default('password'),
});

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export async function POST(request: Request): Promise<NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = loginRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Validation failed for sign-in request.',
        issues: parsed.error.issues.map((i) => ({ path: i.path, message: i.message })),
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const { email, password, method } = parsed.data;
  const serverEnv = getServerEnv();

  if (serverEnv.DATA_SOURCE === 'api') {
    try {
      const authTokenProvider = createInMemoryAuthTokenProvider();
      const http = createHttpClient({
        baseUrl: serverEnv.API_BASE_URL,
        timeoutMs: serverEnv.API_TIMEOUT_MS,
        authTokenProvider,
      });
      const repos = createHttpRepositories(http, authTokenProvider);
      const result = await repos.auth.login({ email, password, method });

      if (!result.ok || !result.user) {
        return NextResponse.json(
          { ok: false, error: result.error ?? 'Authentication failed.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      await setServerSessionCookie(result.user.id);
      return NextResponse.json(
        { ok: true, user: { ...result.user, password: '' } },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    } catch (error: unknown) {
      const normalized = normalizeUnknownError(error);
      return NextResponse.json(
        { ok: false, error: normalized.message },
        { status: normalized.status ?? 502, headers: NO_STORE_HEADERS }
      );
    }
  }

  const normalizedEmail = email.toLowerCase();
  const seed = createSeedDatabase();
  const account = seed.users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!account || !account.active || (method === 'password' && account.password !== password)) {
    return NextResponse.json(
      { ok: false, error: 'Incorrect email or password, or account access is revoked.' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  await setServerSessionCookie(account.id);
  return NextResponse.json(
    { ok: true, user: { ...account, password: '' } },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
