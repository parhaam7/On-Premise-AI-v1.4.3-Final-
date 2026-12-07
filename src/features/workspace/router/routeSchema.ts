import { z } from 'zod';
import type { RouteName, RouteState } from '../domain/types.ts';

export const ROUTE_NAMES = [
  'dashboard',
  'roles',
  'role-detail',
  'role-wizard',
  'models',
  'model-detail',
  'users',
  'user-detail',
  'usage',
  'keys',
  'my-rules',
  'my-models',
  'audit',
  'settings',
  'profile',
] as const;

const routeNameSchema = z.enum(ROUTE_NAMES);

const routeIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9._:-]+$/);

const routeTabSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/);

const routeQuerySchema = z.object({
  page: routeNameSchema.catch('dashboard'),
  id: z.string().trim().min(1).max(128).optional(),
  tab: z.string().trim().min(1).max(64).optional(),
});

export interface RouteMeta {
  page: RouteName;
  requiresAdmin?: boolean;
  requiresManagerOrAdmin?: boolean;
}

export const ROUTE_REGISTRY: Record<RouteName, RouteMeta> = {
  dashboard: { page: 'dashboard' },
  roles: { page: 'roles', requiresManagerOrAdmin: true },
  'role-detail': { page: 'role-detail', requiresManagerOrAdmin: true },
  'role-wizard': { page: 'role-wizard', requiresManagerOrAdmin: true },
  models: { page: 'models', requiresManagerOrAdmin: true },
  'model-detail': { page: 'model-detail', requiresManagerOrAdmin: true },
  users: { page: 'users', requiresManagerOrAdmin: true },
  'user-detail': { page: 'user-detail', requiresManagerOrAdmin: true },
  usage: { page: 'usage' },
  keys: { page: 'keys' },
  'my-rules': { page: 'my-rules' },
  'my-models': { page: 'my-models' },
  audit: { page: 'audit', requiresManagerOrAdmin: true },
  settings: { page: 'settings', requiresAdmin: true },
  profile: { page: 'profile' },
};

/**
 * Validates dynamic route `[id]` parameters as untrusted external input.
 */
export function validateRouteIdParam(raw: string | undefined): string | null {
  if (!raw) return null;
  const decoded = decodeURIComponent(raw);
  const parsed = routeIdSchema.safeParse(decoded);
  return parsed.success ? parsed.data : null;
}

/**
 * Validates optional tab query param as untrusted external input.
 */
export function validateRouteTabParam(raw: string | string[] | undefined): string | undefined {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (!first) return undefined;
  const parsed = routeTabSchema.safeParse(first);
  return parsed.success ? parsed.data : undefined;
}

/**
 * Centralized typed App Router href builder (zero hardcoded path strings scattered across views).
 */
export function buildRouteHref(page: RouteName, id?: string, tab?: string): string {
  const safeId = id ? encodeURIComponent(id) : undefined;
  const safeTab = tab ? encodeURIComponent(tab) : undefined;

  switch (page) {
    case 'dashboard':
      return '/';
    case 'roles':
      return '/roles';
    case 'role-wizard':
      return safeId ? `/roles/${safeId}/edit` : '/roles/new';
    case 'role-detail':
      return safeId ? `/roles/${safeId}` : '/roles';
    case 'models':
      return '/models';
    case 'model-detail':
      return safeId ? `/models/${safeId}` : '/models';
    case 'users':
      return '/users';
    case 'user-detail':
      return safeId ? `/users/${safeId}` : '/users';
    case 'usage':
      return safeId ? `/usage?id=${safeId}` : '/usage';
    case 'keys':
      return safeTab ? `/keys?tab=${safeTab}` : '/keys';
    case 'my-rules':
      return '/my-rules';
    case 'my-models':
      return '/my-models';
    case 'audit':
      return '/audit';
    case 'settings':
      return '/settings';
    case 'profile':
      return '/profile';
    default:
      return '/';
  }
}

/**
 * Maps a Next.js App Router pathname + optional search string back into typed RouteState.
 */
export function parseRouteFromPathname(pathname: string, search = ''): RouteState {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const queryId = params.get('id') || undefined;
  const queryTab = params.get('tab') || undefined;

  if (normalized === '/' || normalized === '/login') {
    const rawPage = params.get('page');
    if (rawPage) {
      return parseRouteFromSearch(search);
    }
    return { page: 'dashboard' };
  }

  const segments = normalized.split('/').filter(Boolean);
  const first = segments[0];
  const second = segments[1] ? decodeURIComponent(segments[1]) : undefined;
  const third = segments[2];

  if (first === 'roles') {
    if (second === 'new') return { page: 'role-wizard' };
    if (second && third === 'edit') return { page: 'role-wizard', id: second };
    if (second) return { page: 'role-detail', id: second };
    return { page: 'roles' };
  }

  if (first === 'models') {
    if (second) return { page: 'model-detail', id: second };
    return { page: 'models' };
  }

  if (first === 'users') {
    if (second) return { page: 'user-detail', id: second };
    return { page: 'users' };
  }

  if (first === 'usage') return { page: 'usage', id: queryId };
  if (first === 'keys') return { page: 'keys', tab: queryTab };
  if (first === 'my-rules') return { page: 'my-rules' };
  if (first === 'my-models') return { page: 'my-models' };
  if (first === 'audit') return { page: 'audit' };
  if (first === 'settings') return { page: 'settings' };
  if (first === 'profile') return { page: 'profile' };

  return { page: 'dashboard' };
}

/**
 * Resolves legacy SPA query URLs (`/?page=roles&id=...&tab=...`) to canonical App Router paths.
 * Returns null if no legacy `page` query parameter is present.
 */
export function resolveLegacyQueryRedirect(
  rawParams: Record<string, string | string[] | undefined>
): string | null {
  const rawPage = Array.isArray(rawParams.page) ? rawParams.page[0] : rawParams.page;
  if (!rawPage) return null;

  const parsedPage = routeNameSchema.safeParse(rawPage);
  if (!parsedPage.success) {
    return '/';
  }

  const rawId = Array.isArray(rawParams.id) ? rawParams.id[0] : rawParams.id;
  const rawTab = Array.isArray(rawParams.tab) ? rawParams.tab[0] : rawParams.tab;
  const safeId = rawId ? validateRouteIdParam(rawId) ?? undefined : undefined;
  const safeTab = validateRouteTabParam(rawTab);

  if (parsedPage.data === 'dashboard') {
    return '/';
  }

  return buildRouteHref(parsedPage.data, safeId, safeTab);
}

/**
 * Parses and validates legacy URL search params as untrusted external input.
 * Malformed or unknown params fall back cleanly to `{ page: 'dashboard' }`.
 */
export function parseRouteFromSearch(search: string): RouteState {
  const params = new URLSearchParams(search);
  const rawPage = params.get('page') ?? undefined;
  const rawId = params.get('id') ?? undefined;
  const rawTab = params.get('tab') ?? undefined;

  const parsed = routeQuerySchema.safeParse({
    page: rawPage,
    id: rawId || undefined,
    tab: rawTab || undefined,
  });

  if (!parsed.success) {
    return { page: 'dashboard' };
  }
  return {
    page: parsed.data.page,
    id: parsed.data.id,
    tab: parsed.data.tab,
  };
}

export function serializeRouteToSearch(route: RouteState): string {
  if (route.page === 'dashboard' && !route.id && !route.tab) {
    return '';
  }
  const params = new URLSearchParams();
  params.set('page', route.page);
  if (route.id) params.set('id', route.id);
  if (route.tab) params.set('tab', route.tab);
  return `?${params.toString()}`;
}
