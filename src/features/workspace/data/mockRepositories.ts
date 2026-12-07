import type { AuthTokenProvider } from '@core/index.ts';
import { paginateItems } from '@shared/index.ts';
import { pickText } from '../domain/i18n.ts';
import type { AppDatabase } from '../domain/types.ts';
import {
  accessRoleDtoSchema,
  apiKeyDtoSchema,
  modelSourceDtoSchema,
  parseContract,
  userDtoSchema,
  workspaceSettingsDtoSchema,
  workspaceSnapshotDtoSchema,
} from '../contracts/dtoSchemas.ts';
import {
  mapKeyDomainToDto,
  mapKeyDtoToDomain,
  mapRoleDomainToDto,
  mapRoleDtoToDomain,
  mapSettingsDomainToDto,
  mapSettingsDtoToDomain,
  mapSnapshotDomainToDto,
  mapSnapshotDtoToDomain,
  mapSourceDomainToDto,
  mapSourceDtoToDomain,
  mapUserDomainToDto,
  mapUserDtoToDomain,
} from '../mappers/dtoMappers.ts';
import type {
  AppRepositories,
  AuthRepository,
  WorkspaceRepository,
} from './repositories.ts';
import type { MockWorkspaceStore } from './mockStore.ts';

function roundTripSnapshot(db: AppDatabase): AppDatabase {
  const dto = mapSnapshotDomainToDto(db, true);
  const validated = parseContract(workspaceSnapshotDtoSchema, dto, 'workspace.snapshot');
  return mapSnapshotDtoToDomain(validated);
}

export function createMockRepositories(
  store: MockWorkspaceStore,
  authTokenProvider: AuthTokenProvider
): AppRepositories {
  const workspace: WorkspaceRepository = {
    async getSnapshot(signal) {
      await store.wait(signal);
      if (store.getSimulationMode() === 'empty') {
        const base = store.getDb();
        return roundTripSnapshot({
          ...base,
          roles: [],
          sources: [],
          keys: [],
          usage: [],
          audit: [],
        });
      }
      return roundTripSnapshot(store.getDb());
    },

    async saveSnapshot(next, signal) {
      await store.wait(signal);
      const validated = roundTripSnapshot(next);
      return store.setDb(validated);
    },

    async resetWorkspace(signal) {
      await store.wait(signal);
      const fresh = store.reset();
      return roundTripSnapshot(fresh);
    },

    async listRules(params = {}, signal) {
      await store.wait(signal);
      const db = roundTripSnapshot(store.getDb());
      const query = params.search?.trim().toLowerCase() ?? '';
      const filtered = db.roles.filter((role) => {
        if (params.type && params.type !== 'all' && role.type !== params.type) return false;
        if (params.status === 'active' && !role.active) return false;
        if (params.status === 'inactive' && role.active) return false;
        if (query) {
          const en = pickText(role.name, 'en').toLowerCase();
          const fa = pickText(role.name, 'fa').toLowerCase();
          if (!en.includes(query) && !fa.includes(query) && !role.notes.toLowerCase().includes(query)) {
            return false;
          }
        }
        return true;
      });
      return paginateItems(filtered, params.page ?? 1, params.pageSize ?? 20);
    },

    async listModels(signal) {
      await store.wait(signal);
      return roundTripSnapshot(store.getDb()).sources;
    },

    async listUsers(params = {}, signal) {
      await store.wait(signal);
      const db = roundTripSnapshot(store.getDb());
      const query = params.search?.trim().toLowerCase() ?? '';
      const filtered = db.users.filter((user) => {
        if (params.role && params.role !== 'all' && user.role !== params.role) return false;
        if (params.groupId && params.groupId !== 'all' && user.groupId !== params.groupId) {
          return false;
        }
        if (params.status === 'active' && !user.active) return false;
        if (params.status === 'revoked' && user.active) return false;
        if (query) {
          const en = pickText(user.name, 'en').toLowerCase();
          const fa = pickText(user.name, 'fa').toLowerCase();
          if (
            !en.includes(query) &&
            !fa.includes(query) &&
            !user.email.toLowerCase().includes(query) &&
            !user.handle.toLowerCase().includes(query)
          ) {
            return false;
          }
        }
        return true;
      });
      return paginateItems(filtered, params.page ?? 1, params.pageSize ?? 20);
    },

    async listKeys(userId, signal) {
      await store.wait(signal);
      const db = roundTripSnapshot(store.getDb());
      return userId ? db.keys.filter((k) => k.user === userId) : db.keys;
    },

    async listUsage(params = {}, signal) {
      await store.wait(signal);
      const db = roundTripSnapshot(store.getDb());
      const filtered = db.usage.filter((row) => {
        if (params.userId && row.user !== params.userId) return false;
        if (params.roleId && row.roleId !== params.roleId) return false;
        if (params.model && row.model !== params.model) return false;
        if (params.status && params.status !== 'all' && row.status !== params.status) return false;
        if (params.from !== undefined && row.time < params.from) return false;
        if (params.to !== undefined && row.time > params.to) return false;
        return true;
      });
      return paginateItems(filtered, params.page ?? 1, params.pageSize ?? 20);
    },

    async listAudit(params = {}, signal) {
      await store.wait(signal);
      const db = roundTripSnapshot(store.getDb());
      const query = params.search?.trim().toLowerCase() ?? '';
      const filtered = db.audit.filter((evt) => {
        if (params.result && params.result !== 'all' && evt.result !== params.result) return false;
        if (params.method && params.method !== 'all' && evt.method !== params.method) return false;
        if (query) {
          const en = pickText(evt.summary, 'en').toLowerCase();
          if (
            !en.includes(query) &&
            !evt.email.toLowerCase().includes(query) &&
            !evt.action.toLowerCase().includes(query)
          ) {
            return false;
          }
        }
        return true;
      });
      return paginateItems(filtered, params.page ?? 1, params.pageSize ?? 20);
    },

    async upsertRule(role, signal) {
      await store.wait(signal);
      const dto = parseContract(accessRoleDtoSchema, mapRoleDomainToDto(role), 'mock.rules.upsert');
      const mapped = mapRoleDtoToDomain(dto);
      const db = store.getDb();
      const exists = db.roles.some((r) => r.id === mapped.id);
      store.setDb({
        ...db,
        roles: exists ? db.roles.map((r) => (r.id === mapped.id ? mapped : r)) : [mapped, ...db.roles],
      });
      return mapped;
    },

    async deleteRule(roleId, signal) {
      await store.wait(signal);
      const db = store.getDb();
      store.setDb({
        ...db,
        roles: db.roles.filter((r) => r.id !== roleId),
        memberships: db.memberships.filter((m) => m.roleId !== roleId),
      });
    },

    async upsertModelSource(source, signal) {
      await store.wait(signal);
      const dto = parseContract(
        modelSourceDtoSchema,
        mapSourceDomainToDto(source),
        'mock.models.upsert'
      );
      const mapped = mapSourceDtoToDomain(dto);
      const db = store.getDb();
      const exists = db.sources.some((s) => s.id === mapped.id);
      store.setDb({
        ...db,
        sources: exists
          ? db.sources.map((s) => (s.id === mapped.id ? mapped : s))
          : [mapped, ...db.sources],
      });
      return mapped;
    },

    async deleteModelSource(sourceId, signal) {
      await store.wait(signal);
      const db = store.getDb();
      store.setDb({
        ...db,
        sources: db.sources.filter((s) => s.id !== sourceId),
      });
    },

    async upsertUser(user, signal) {
      await store.wait(signal);
      const dto = parseContract(
        userDtoSchema,
        mapUserDomainToDto(user, true),
        'mock.users.upsert'
      );
      const mapped = mapUserDtoToDomain(dto);
      const db = store.getDb();
      const exists = db.users.some((u) => u.id === mapped.id);
      store.setDb({
        ...db,
        users: exists ? db.users.map((u) => (u.id === mapped.id ? mapped : u)) : [mapped, ...db.users],
      });
      return mapped;
    },

    async deleteUser(userId, signal) {
      await store.wait(signal);
      const db = store.getDb();
      store.setDb({
        ...db,
        users: db.users.filter((u) => u.id !== userId),
        memberships: db.memberships.filter((m) => m.user !== userId),
        keys: db.keys.filter((k) => k.user !== userId),
      });
    },

    async upsertKey(key, signal) {
      await store.wait(signal);
      const dto = parseContract(apiKeyDtoSchema, mapKeyDomainToDto(key), 'mock.keys.upsert');
      const mapped = mapKeyDtoToDomain(dto);
      const db = store.getDb();
      const exists = db.keys.some((k) => k.id === mapped.id);
      store.setDb({
        ...db,
        keys: exists ? db.keys.map((k) => (k.id === mapped.id ? mapped : k)) : [mapped, ...db.keys],
      });
      return mapped;
    },

    async deleteKey(keyId, signal) {
      await store.wait(signal);
      const db = store.getDb();
      store.setDb({
        ...db,
        keys: db.keys.filter((k) => k.id !== keyId),
      });
    },

    async updateSettings(patch, signal) {
      await store.wait(signal);
      const db = store.getDb();
      const merged = { ...db.settings, ...patch };
      const dto = parseContract(
        workspaceSettingsDtoSchema,
        mapSettingsDomainToDto(merged),
        'workspace.settings'
      );
      const mapped = mapSettingsDtoToDomain(dto);
      store.setDb({ ...db, settings: mapped });
      return mapped;
    },
  };

  const auth: AuthRepository = {
    async login(payload, signal) {
      await store.wait(signal);
      const db = store.getDb();
      const method = payload.method ?? 'password';
      const normalized = payload.email.trim().toLowerCase();
      const account = db.users.find((u) => u.email.toLowerCase() === normalized);

      if (!account || !account.active || (method === 'password' && account.password !== payload.password)) {
        return {
          ok: false,
          error: 'Incorrect email or password, or account access is revoked.',
        };
      }

      const now = Date.now();
      const updatedUser = { ...account, online: true, lastLogin: now, lastActivity: now };
      store.setDb({
        ...db,
        users: db.users.map((u) => (u.id === account.id ? updatedUser : u)),
      });
      store.setActiveUserId(account.id);
      authTokenProvider.setAccessToken(`mock-session-${account.id}-${now}`);

      const validatedDto = parseContract(
        userDtoSchema,
        mapUserDomainToDto(updatedUser, true),
        'auth.login.user'
      );
      return { ok: true, user: mapUserDtoToDomain(validatedDto) };
    },

    async logout(signal) {
      await store.wait(signal);
      store.setActiveUserId(null);
      authTokenProvider.clear();
    },

    async getCurrentUser(signal) {
      await store.wait(signal);
      const userId = store.getActiveUserId();
      if (!userId) return null;
      const found = store.getDb().users.find((u) => u.id === userId && u.active);
      if (!found) return null;
      const validatedDto = parseContract(
        userDtoSchema,
        mapUserDomainToDto(found, true),
        'auth.me.user'
      );
      return mapUserDtoToDomain(validatedDto);
    },

    async changePassword(userId, newPassword, signal) {
      await store.wait(signal);
      const db = store.getDb();
      store.setDb({
        ...db,
        users: db.users.map((u) =>
          u.id === userId
            ? { ...u, password: newPassword, mustChangePassword: false, lastActivity: Date.now() }
            : u
        ),
      });
    },
  };

  return {
    mode: 'mock',
    workspace,
    auth,
  };
}
