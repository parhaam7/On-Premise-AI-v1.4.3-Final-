export interface RulesQueryParams {
  search?: string;
  type?: 'all' | 'local' | 'internet' | 'mixed';
  status?: 'all' | 'active' | 'inactive';
  page?: number;
  pageSize?: number;
}

export interface UsersQueryParams {
  search?: string;
  role?: 'all' | 'admin' | 'manager' | 'user';
  groupId?: string;
  status?: 'all' | 'active' | 'revoked';
  page?: number;
  pageSize?: number;
}

export interface UsageQueryParams {
  userId?: string;
  roleId?: string;
  model?: string;
  status?: 'all' | 200 | 429 | 503;
  from?: number;
  to?: number;
  page?: number;
  pageSize?: number;
}

export interface AuditQueryParams {
  search?: string;
  result?: 'all' | 'success' | 'denied' | 'error';
  method?: 'all' | 'POST' | 'PATCH' | 'DELETE';
  page?: number;
  pageSize?: number;
}

/**
 * Deterministic TanStack Query Key Factory for all workspace domain slices.
 */
export const workspaceKeys = {
  all: ['workspace'] as const,
  snapshot: () => [...workspaceKeys.all, 'snapshot'] as const,
  session: () => [...workspaceKeys.all, 'session'] as const,
  rules: {
    all: () => [...workspaceKeys.all, 'rules'] as const,
    list: (params: RulesQueryParams = {}) => [...workspaceKeys.rules.all(), 'list', params] as const,
    detail: (id: string) => [...workspaceKeys.rules.all(), 'detail', id] as const,
  },
  models: {
    all: () => [...workspaceKeys.all, 'models'] as const,
    list: () => [...workspaceKeys.models.all(), 'list'] as const,
    detail: (id: string) => [...workspaceKeys.models.all(), 'detail', id] as const,
  },
  users: {
    all: () => [...workspaceKeys.all, 'users'] as const,
    list: (params: UsersQueryParams = {}) => [...workspaceKeys.users.all(), 'list', params] as const,
    detail: (id: string) => [...workspaceKeys.users.all(), 'detail', id] as const,
  },
  keys: {
    all: () => [...workspaceKeys.all, 'keys'] as const,
    list: (userId?: string) => [...workspaceKeys.keys.all(), 'list', userId ?? 'all'] as const,
  },
  usage: {
    all: () => [...workspaceKeys.all, 'usage'] as const,
    list: (params: UsageQueryParams = {}) => [...workspaceKeys.usage.all(), 'list', params] as const,
  },
  audit: {
    all: () => [...workspaceKeys.all, 'audit'] as const,
    list: (params: AuditQueryParams = {}) => [...workspaceKeys.audit.all(), 'list', params] as const,
  },
  settings: () => [...workspaceKeys.all, 'settings'] as const,
};
