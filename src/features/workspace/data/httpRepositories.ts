import { z } from 'zod';
import {
  API_ENDPOINTS,
  isAppError,
  type AuthTokenProvider,
  type HttpClient,
} from '@core/index.ts';
import { paginateItems } from '@shared/index.ts';
import {
  accessRoleDtoSchema,
  apiKeyDtoSchema,
  auditEventDtoSchema,
  loginResponseDtoSchema,
  modelSourceDtoSchema,
  parseContract,
  usageRecordDtoSchema,
  userDtoSchema,
  workspaceSettingsDtoSchema,
  workspaceSnapshotDtoSchema,
} from '../contracts/dtoSchemas.ts';
import {
  mapAuditDtoToDomain,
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
  mapUsageDtoToDomain,
  mapUserDomainToDto,
  mapUserDtoToDomain,
} from '../mappers/dtoMappers.ts';
import type {
  AppRepositories,
  AuthRepository,
  WorkspaceRepository,
} from './repositories.ts';

export function createHttpRepositories(
  http: HttpClient,
  authTokenProvider: AuthTokenProvider
): AppRepositories {
  const workspace: WorkspaceRepository = {
    async getSnapshot(signal) {
      const raw = await http.get(API_ENDPOINTS.workspace.snapshot, { signal });
      const dto = parseContract(workspaceSnapshotDtoSchema, raw, 'http.workspace.snapshot');
      return mapSnapshotDtoToDomain(dto);
    },

    async saveSnapshot(next, signal) {
      const payload = mapSnapshotDomainToDto(next, false);
      const raw = await http.post(API_ENDPOINTS.workspace.backupImport, payload, { signal });
      const dto = parseContract(workspaceSnapshotDtoSchema, raw, 'http.workspace.saveSnapshot');
      return mapSnapshotDtoToDomain(dto);
    },

    async resetWorkspace(signal) {
      const raw = await http.get(API_ENDPOINTS.workspace.snapshot, { signal });
      const dto = parseContract(workspaceSnapshotDtoSchema, raw, 'http.workspace.reset');
      return mapSnapshotDtoToDomain(dto);
    },

    async listRules(params = {}, signal) {
      const raw = await http.get(API_ENDPOINTS.rules.list, {
        signal,
        query: {
          search: params.search,
          type: params.type,
          status: params.status,
          page: params.page,
          page_size: params.pageSize,
        },
      });
      const items = parseContract(z.array(accessRoleDtoSchema), raw, 'http.rules.list').map(
        mapRoleDtoToDomain
      );
      return paginateItems(items, params.page ?? 1, params.pageSize ?? 20);
    },

    async listModels(signal) {
      const raw = await http.get(API_ENDPOINTS.models.list, { signal });
      return parseContract(z.array(modelSourceDtoSchema), raw, 'http.models.list').map(
        mapSourceDtoToDomain
      );
    },

    async listUsers(params = {}, signal) {
      const raw = await http.get(API_ENDPOINTS.users.list, {
        signal,
        query: {
          search: params.search,
          role: params.role,
          group_id: params.groupId,
          status: params.status,
          page: params.page,
          page_size: params.pageSize,
        },
      });
      const items = parseContract(z.array(userDtoSchema), raw, 'http.users.list').map(
        mapUserDtoToDomain
      );
      return paginateItems(items, params.page ?? 1, params.pageSize ?? 20);
    },

    async listKeys(userId, signal) {
      const endpoint = userId ? API_ENDPOINTS.keys.selfList : API_ENDPOINTS.keys.adminList;
      const raw = await http.get(endpoint, {
        signal,
        query: userId ? { user_id: userId } : undefined,
      });
      return parseContract(z.array(apiKeyDtoSchema), raw, 'http.keys.list').map(mapKeyDtoToDomain);
    },

    async listUsage(params = {}, signal) {
      const raw = await http.get(API_ENDPOINTS.usage.adminList, {
        signal,
        query: {
          user_id: params.userId,
          role_id: params.roleId,
          model: params.model,
          status: params.status === 'all' ? undefined : params.status,
          from: params.from,
          to: params.to,
          page: params.page,
          page_size: params.pageSize,
        },
      });
      const items = parseContract(z.array(usageRecordDtoSchema), raw, 'http.usage.list').map(
        mapUsageDtoToDomain
      );
      return paginateItems(items, params.page ?? 1, params.pageSize ?? 20);
    },

    async listAudit(params = {}, signal) {
      const raw = await http.get(API_ENDPOINTS.audit.list, {
        signal,
        query: {
          search: params.search,
          result: params.result,
          method: params.method,
          page: params.page,
          page_size: params.pageSize,
        },
      });
      const items = parseContract(z.array(auditEventDtoSchema), raw, 'http.audit.list').map(
        mapAuditDtoToDomain
      );
      return paginateItems(items, params.page ?? 1, params.pageSize ?? 20);
    },

    async upsertRule(role, signal) {
      const payload = mapRoleDomainToDto(role);
      const raw = await http.put(API_ENDPOINTS.rules.detail(role.id), payload, { signal });
      return mapRoleDtoToDomain(parseContract(accessRoleDtoSchema, raw, 'http.rules.upsert'));
    },

    async deleteRule(roleId, signal) {
      await http.delete(API_ENDPOINTS.rules.detail(roleId), { signal });
    },

    async upsertModelSource(source, signal) {
      const payload = mapSourceDomainToDto(source);
      const raw = await http.put(API_ENDPOINTS.models.detail(source.id), payload, { signal });
      return mapSourceDtoToDomain(parseContract(modelSourceDtoSchema, raw, 'http.models.upsert'));
    },

    async deleteModelSource(sourceId, signal) {
      await http.delete(API_ENDPOINTS.models.detail(sourceId), { signal });
    },

    async upsertUser(user, signal) {
      const payload = mapUserDomainToDto(user, false);
      const raw = await http.put(API_ENDPOINTS.users.detail(user.id), payload, { signal });
      return mapUserDtoToDomain(parseContract(userDtoSchema, raw, 'http.users.upsert'));
    },

    async deleteUser(userId, signal) {
      await http.delete(API_ENDPOINTS.users.detail(userId), { signal });
    },

    async upsertKey(key, signal) {
      const payload = mapKeyDomainToDto(key);
      const raw = await http.put(API_ENDPOINTS.keys.adminDetail(key.id), payload, { signal });
      return mapKeyDtoToDomain(parseContract(apiKeyDtoSchema, raw, 'http.keys.upsert'));
    },

    async deleteKey(keyId, signal) {
      await http.delete(API_ENDPOINTS.keys.adminDetail(keyId), { signal });
    },

    async updateSettings(patch, signal) {
      const currentRaw = await http.get(API_ENDPOINTS.settings.workspace, { signal });
      const current = mapSettingsDtoToDomain(
        parseContract(workspaceSettingsDtoSchema, currentRaw, 'http.settings.get')
      );
      const nextDto = mapSettingsDomainToDto({ ...current, ...patch });
      const raw = await http.patch(API_ENDPOINTS.settings.workspace, nextDto, { signal });
      return mapSettingsDtoToDomain(
        parseContract(workspaceSettingsDtoSchema, raw, 'http.settings.patch')
      );
    },
  };

  const auth: AuthRepository = {
    async login(payload, signal) {
      try {
        const raw = await http.post(
          API_ENDPOINTS.auth.login,
          {
            email: payload.email.trim().toLowerCase(),
            password: payload.password,
            auth_method: payload.method ?? 'password',
          },
          { signal }
        );
        const dto = parseContract(loginResponseDtoSchema, raw, 'http.auth.login');
        if (dto.access_token) {
          authTokenProvider.setAccessToken(dto.access_token);
        }
        return { ok: true, user: mapUserDtoToDomain(dto.user) };
      } catch (error) {
        if (isAppError(error) && (error.code === 'AUTH' || error.code === 'FORBIDDEN')) {
          return { ok: false, error: error.message };
        }
        throw error;
      }
    },

    async logout(signal) {
      try {
        await http.post(API_ENDPOINTS.auth.logout, undefined, { signal });
      } finally {
        authTokenProvider.clear();
      }
    },

    async getCurrentUser(signal) {
      try {
        const raw = await http.get(API_ENDPOINTS.auth.me, { signal });
        const dto = parseContract(userDtoSchema, raw, 'http.auth.me');
        return mapUserDtoToDomain(dto);
      } catch (error) {
        if (isAppError(error) && error.code === 'AUTH') {
          authTokenProvider.clear();
          return null;
        }
        throw error;
      }
    },

    async changePassword(_userId, newPassword, signal) {
      await http.post(
        API_ENDPOINTS.auth.changePassword,
        { new_password: newPassword },
        { signal }
      );
    },
  };

  return {
    mode: 'api',
    workspace,
    auth,
  };
}
