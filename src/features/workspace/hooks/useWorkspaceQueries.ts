'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { logger, normalizeUnknownError } from '@core/index.ts';
import type { AppDatabase } from '../domain/types.ts';
import { useRepositories } from '../data/RepositoryContext.tsx';
import {
  workspaceKeys,
  type AuditQueryParams,
  type RulesQueryParams,
  type UsageQueryParams,
  type UsersQueryParams,
} from '../data/queryKeys.ts';

export function useWorkspaceSnapshotQuery(initialData?: AppDatabase) {
  const { workspace } = useRepositories();
  return useQuery({
    queryKey: workspaceKeys.snapshot(),
    queryFn: ({ signal }) => workspace.getSnapshot(signal),
    initialData,
    staleTime: 30_000,
  });
}

export function useSaveWorkspaceMutation() {
  const { workspace } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (next: AppDatabase) => workspace.saveSnapshot(next),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: workspaceKeys.snapshot() });
      const previous = queryClient.getQueryData<AppDatabase>(workspaceKeys.snapshot());
      queryClient.setQueryData(workspaceKeys.snapshot(), next);
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(workspaceKeys.snapshot(), context.previous);
      }
      const normalized = normalizeUnknownError(error);
      logger.error('workspace.save_failed', { code: normalized.code, message: normalized.message });
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(workspaceKeys.snapshot(), saved);
    },
  });
}

export function useResetWorkspaceMutation() {
  const { workspace } = useRepositories();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => workspace.resetWorkspace(),
    onSuccess: (fresh) => {
      queryClient.setQueryData(workspaceKeys.snapshot(), fresh);
      void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
    },
  });
}

export function useRulesQuery(params: RulesQueryParams = {}) {
  const { workspace } = useRepositories();
  return useQuery({
    queryKey: workspaceKeys.rules.list(params),
    queryFn: ({ signal }) => workspace.listRules(params, signal),
    staleTime: 15_000,
  });
}

export function useUsersQuery(params: UsersQueryParams = {}) {
  const { workspace } = useRepositories();
  return useQuery({
    queryKey: workspaceKeys.users.list(params),
    queryFn: ({ signal }) => workspace.listUsers(params, signal),
    staleTime: 15_000,
  });
}

export function useUsageQuery(params: UsageQueryParams = {}) {
  const { workspace } = useRepositories();
  return useQuery({
    queryKey: workspaceKeys.usage.list(params),
    queryFn: ({ signal }) => workspace.listUsage(params, signal),
    staleTime: 10_000,
  });
}

export function useAuditQuery(params: AuditQueryParams = {}) {
  const { workspace } = useRepositories();
  return useQuery({
    queryKey: workspaceKeys.audit.list(params),
    queryFn: ({ signal }) => workspace.listAudit(params, signal),
    staleTime: 15_000,
  });
}
