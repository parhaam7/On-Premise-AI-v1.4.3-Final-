import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSeedDatabase, DEMO_PASSWORD } from '@features/workspace';
import { sanitizeSnapshotForClient } from '@features/workspace/server.ts';

const mockCookieStore = {
  get: vi.fn<(name: string) => { value: string } | undefined>(() => undefined),
  set: vi.fn(),
};

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => mockCookieStore),
}));

import { GET as healthGet } from '../api/health/route.app.ts';
import { POST as loginPost } from '../api/auth/login/route.app.ts';
import { POST as logoutPost } from '../api/auth/logout/route.app.ts';

describe('Next.js Route Handlers & Server-to-Client DTO Security', () => {
  beforeEach(() => {
    mockCookieStore.get.mockReset();
    mockCookieStore.set.mockReset();
  });

  it('strips plaintext passwords when sanitizing workspace snapshots for Client Components', () => {
    const raw = createSeedDatabase(1_760_000_000_000);
    expect(raw.users.some((u) => u.password.length > 0)).toBe(true);

    const sanitized = sanitizeSnapshotForClient(raw);
    expect(sanitized.users).toHaveLength(raw.users.length);
    expect(sanitized.users.every((u) => u.password === '')).toBe(true);
  });

  it('returns 200 with Cache-Control: no-store on GET /api/health', async () => {
    const response = await healthGet();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = (await response.json()) as { status: string; mode: string };
    expect(body.status).toBe('ok');
    expect(body.mode).toBe('mock');
  });

  it('rejects malformed payloads with 400 and bad credentials with 401 on POST /api/auth/login', async () => {
    const badJsonReq = new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: '' }),
    });
    const badRes = await loginPost(badJsonReq);
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get('cache-control')).toBe('no-store');

    const badCredsReq = new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'sara@onprem.example',
        password: 'wrong-password',
        method: 'password',
      }),
    });
    const unauthRes = await loginPost(badCredsReq);
    expect(unauthRes.status).toBe(401);
    expect(mockCookieStore.set).not.toHaveBeenCalled();
  });

  it('authenticates valid credentials on POST /api/auth/login, sets HttpOnly cookie, and strips password', async () => {
    const validReq = new Request('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'sara@onprem.example',
        password: DEMO_PASSWORD,
        method: 'password',
      }),
    });

    const response = await loginPost(validReq);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');

    const body = (await response.json()) as { ok: boolean; user: { id: string; password: string } };
    expect(body.ok).toBe(true);
    expect(body.user.id).toBe('sara');
    expect(body.user.password).toBe('');
    expect(mockCookieStore.set).toHaveBeenCalledTimes(1);
    expect(mockCookieStore.set.mock.calls[0]?.[2]).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });
  });

  it('clears the HttpOnly session cookie on POST /api/auth/logout', async () => {
    const response = await logoutPost();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(mockCookieStore.set).toHaveBeenCalledTimes(1);
  });
});
