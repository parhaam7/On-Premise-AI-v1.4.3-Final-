import 'server-only';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import {
  createHttpClient,
  createInMemoryAuthTokenProvider,
  logger,
  normalizeUnknownError,
} from '@core/index.ts';
import { getServerEnv, getServerSessionCookie } from '@core/server.ts';
import { createHttpRepositories } from './data/httpRepositories.ts';
import { createSeedDatabase } from './domain/seed.ts';
import type { AppDatabase, User } from './domain/types.ts';

/**
 * Strips sensitive credential fields before serializing workspace data
 * across Server Component -> Client Component props or RSC flight payloads.
 */
export function sanitizeSnapshotForClient(db: AppDatabase): AppDatabase {
  return {
    ...db,
    users: db.users.map((user) => ({
      ...user,
      password: '',
    })),
  };
}

export interface ServerWorkspaceData {
  snapshot: AppDatabase;
  sanitizedSnapshot: AppDatabase;
  serverNow: number;
  dataSource: 'mock' | 'api';
}

/**
 * Per-request deduplicated server snapshot loader.
 * Calls upstream Sub2api directly in `api` mode (with explicit `cache: 'no-store'`),
 * or constructs a deterministic request-scoped mock seed snapshot in `mock` mode.
 */
export const getServerWorkspaceData = cache(async (): Promise<ServerWorkspaceData> => {
  const env = getServerEnv();
  const serverNow = Date.now();

  if (env.DATA_SOURCE === 'api') {
    const authTokenProvider = createInMemoryAuthTokenProvider();
    const http = createHttpClient({
      baseUrl: env.API_BASE_URL,
      timeoutMs: env.API_TIMEOUT_MS,
      authTokenProvider,
    });
    const repos = createHttpRepositories(http, authTokenProvider);
    try {
      const snapshot = await repos.workspace.getSnapshot();
      return {
        snapshot,
        sanitizedSnapshot: sanitizeSnapshotForClient(snapshot),
        serverNow,
        dataSource: 'api',
      };
    } catch (error: unknown) {
      const normalized = normalizeUnknownError(error);
      logger.warn('server.workspace_snapshot_fallback', {
        code: normalized.code,
        message: normalized.message,
      });
      const emptySeed = createSeedDatabase(serverNow);
      return {
        snapshot: emptySeed,
        sanitizedSnapshot: sanitizeSnapshotForClient(emptySeed),
        serverNow,
        dataSource: 'api',
      };
    }
  }

  const seed = createSeedDatabase(serverNow);
  return {
    snapshot: seed,
    sanitizedSnapshot: sanitizeSnapshotForClient(seed),
    serverNow,
    dataSource: 'mock',
  };
});

export interface ServerAuthContext extends ServerWorkspaceData {
  sessionUserId: string | null;
  currentUser: User | null;
  isAdmin: boolean;
  isManagerOrAdmin: boolean;
}

/**
 * Server-side Data Access Layer (DAL) session + RBAC verification.
 * Deduplicated per request via React.cache.
 */
export const getServerAuthContext = cache(async (): Promise<ServerAuthContext> => {
  const [cookieState, workspace] = await Promise.all([
    getServerSessionCookie(),
    getServerWorkspaceData(),
  ]);

  let resolvedUserId: string | null = null;
  if (cookieState.state === 'authenticated') {
    resolvedUserId = cookieState.userId;
  } else if (cookieState.state === 'unset' && workspace.dataSource === 'mock') {
    // Zero-config mock demo defaults to seeded Admin so initial load matches reference UX
    resolvedUserId = 'admin';
  }

  const rawUser = resolvedUserId
    ? workspace.sanitizedSnapshot.users.find((u) => u.id === resolvedUserId && u.active) ?? null
    : null;

  return {
    ...workspace,
    sessionUserId: rawUser ? rawUser.id : null,
    currentUser: rawUser,
    isAdmin: rawUser?.role === 'admin',
    isManagerOrAdmin: rawUser?.role === 'admin' || rawUser?.role === 'manager',
  };
});

/**
 * Enforces an authenticated session at the Server Component / DAL boundary.
 */
export async function requireServerSession(): Promise<ServerAuthContext & { currentUser: User }> {
  const ctx = await getServerAuthContext();
  if (!ctx.currentUser) {
    redirect('/login');
  }
  return { ...ctx, currentUser: ctx.currentUser };
}

/**
 * Enforces manager or admin role at the Server Component / DAL boundary.
 */
export async function requireManagerOrAdminSession(
  fallbackPath = '/'
): Promise<ServerAuthContext & { currentUser: User }> {
  const ctx = await requireServerSession();
  if (!ctx.isManagerOrAdmin) {
    redirect(fallbackPath);
  }
  return ctx;
}

/**
 * Enforces admin-only role at the Server Component / DAL boundary.
 */
export async function requireAdminSession(
  fallbackPath = '/'
): Promise<ServerAuthContext & { currentUser: User }> {
  const ctx = await requireServerSession();
  if (!ctx.isAdmin) {
    redirect(fallbackPath);
  }
  return ctx;
}

/**
 * Triggers a real HTTP 404 via Next.js notFound() if a resource does not exist.
 */
export function assertResourceFound<T>(resource: T | undefined | null): T {
  if (resource == null) {
    notFound();
  }
  return resource;
}
