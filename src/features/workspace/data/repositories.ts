import type { PaginationResult } from '@shared/index.ts';
import type {
  AccessRole,
  ApiKey,
  AppDatabase,
  AuditEvent,
  ModelSource,
  UsageRecord,
  User,
  WorkspaceSettings,
} from '../domain/types.ts';
import type {
  AuditQueryParams,
  RulesQueryParams,
  UsageQueryParams,
  UsersQueryParams,
} from './queryKeys.ts';

export interface LoginPayload {
  email: string;
  password: string;
  method?: AuditEvent['auth'];
}

export interface LoginResult {
  ok: boolean;
  user?: User;
  error?: string;
}

export interface AuthRepository {
  login: (payload: LoginPayload, signal?: AbortSignal) => Promise<LoginResult>;
  logout: (signal?: AbortSignal) => Promise<void>;
  getCurrentUser: (signal?: AbortSignal) => Promise<User | null>;
  changePassword: (userId: string, newPassword: string, signal?: AbortSignal) => Promise<void>;
}

export interface WorkspaceRepository {
  getSnapshot: (signal?: AbortSignal) => Promise<AppDatabase>;
  saveSnapshot: (next: AppDatabase, signal?: AbortSignal) => Promise<AppDatabase>;
  resetWorkspace: (signal?: AbortSignal) => Promise<AppDatabase>;
  listRules: (
    params?: RulesQueryParams,
    signal?: AbortSignal
  ) => Promise<PaginationResult<AccessRole>>;
  listModels: (signal?: AbortSignal) => Promise<ModelSource[]>;
  listUsers: (
    params?: UsersQueryParams,
    signal?: AbortSignal
  ) => Promise<PaginationResult<User>>;
  listKeys: (userId?: string, signal?: AbortSignal) => Promise<ApiKey[]>;
  listUsage: (
    params?: UsageQueryParams,
    signal?: AbortSignal
  ) => Promise<PaginationResult<UsageRecord>>;
  listAudit: (
    params?: AuditQueryParams,
    signal?: AbortSignal
  ) => Promise<PaginationResult<AuditEvent>>;
  upsertRule: (role: AccessRole, signal?: AbortSignal) => Promise<AccessRole>;
  deleteRule: (roleId: string, signal?: AbortSignal) => Promise<void>;
  upsertModelSource: (source: ModelSource, signal?: AbortSignal) => Promise<ModelSource>;
  deleteModelSource: (sourceId: string, signal?: AbortSignal) => Promise<void>;
  upsertUser: (user: User, signal?: AbortSignal) => Promise<User>;
  deleteUser: (userId: string, signal?: AbortSignal) => Promise<void>;
  upsertKey: (key: ApiKey, signal?: AbortSignal) => Promise<ApiKey>;
  deleteKey: (keyId: string, signal?: AbortSignal) => Promise<void>;
  updateSettings: (
    patch: Partial<WorkspaceSettings>,
    signal?: AbortSignal
  ) => Promise<WorkspaceSettings>;
}

export interface AppRepositories {
  mode: 'mock' | 'api';
  workspace: WorkspaceRepository;
  auth: AuthRepository;
}
