export * from './domain/types.ts';
export * from './domain/i18n.ts';
export * from './domain/logic.ts';
export {
  createSeedDatabase,
  DAY,
  DEMO_PASSWORD,
  HOUR,
  PROVIDER_CATALOG,
} from './domain/seed.ts';

export {
  accessRoleDtoSchema,
  apiKeyDtoSchema,
  auditEventDtoSchema,
  loginResponseDtoSchema,
  modelSourceDtoSchema,
  parseContract,
  roleMembershipDtoSchema,
  usageRecordDtoSchema,
  userDtoSchema,
  userGroupDtoSchema,
  workspaceSettingsDtoSchema,
  workspaceSnapshotDtoSchema,
  type AccessRoleDto,
  type ApiKeyDto,
  type AuditEventDto,
  type LoginResponseDto,
  type ModelSourceDto,
  type RoleMembershipDto,
  type UsageRecordDto,
  type UserDto,
  type UserGroupDto,
  type WorkspaceSettingsDto,
  type WorkspaceSnapshotDto,
} from './contracts/dtoSchemas.ts';

export {
  mapAuditDomainToDto,
  mapAuditDtoToDomain,
  mapGroupDomainToDto,
  mapGroupDtoToDomain,
  mapKeyDomainToDto,
  mapKeyDtoToDomain,
  mapMembershipDomainToDto,
  mapMembershipDtoToDomain,
  mapRoleDomainToDto,
  mapRoleDtoToDomain,
  mapSettingsDomainToDto,
  mapSettingsDtoToDomain,
  mapSnapshotDomainToDto,
  mapSnapshotDtoToDomain,
  mapSourceDomainToDto,
  mapSourceDtoToDomain,
  mapUsageDomainToDto,
  mapUsageDtoToDomain,
  mapUserDomainToDto,
  mapUserDtoToDomain,
} from './mappers/dtoMappers.ts';

export { createHttpRepositories } from './data/httpRepositories.ts';
export { createMockRepositories } from './data/mockRepositories.ts';
export {
  MockWorkspaceStore,
  type MockSimulationMode,
  type MockStoreOptions,
} from './data/mockStore.ts';
export {
  workspaceKeys,
  type AuditQueryParams,
  type RulesQueryParams,
  type UsageQueryParams,
  type UsersQueryParams,
} from './data/queryKeys.ts';
export {
  type AppRepositories,
  type AuthRepository,
  type LoginPayload,
  type LoginResult,
  type WorkspaceRepository,
} from './data/repositories.ts';
export {
  RepositoryProvider,
  useMockStore,
  useRepositories,
  type RepositoryContextValue,
} from './data/RepositoryContext.tsx';

export {
  useAuditQuery,
  useResetWorkspaceMutation,
  useRulesQuery,
  useSaveWorkspaceMutation,
  useUsageQuery,
  useUsersQuery,
  useWorkspaceSnapshotQuery,
} from './hooks/useWorkspaceQueries.ts';
export {
  useWorkspace,
  WorkspaceProvider,
  type ToastItem,
  type WorkspaceContextValue,
  type WorkspaceNavigationAdapter,
  type WorkspaceProviderProps,
} from './hooks/WorkspaceContext.tsx';

export { WorkspaceShell } from './components/WorkspaceShell.tsx';
export { DistributionChart, TimeSeriesChart } from './components/Charts.tsx';
export { LocalCapacityCalibration } from './components/LocalCapacityCalibration.tsx';
export { MemberPriorityEditor } from './components/MemberPriorityEditor.tsx';
export {
  RoleScheduleBadge,
  type RoleScheduleBadgeProps,
} from './components/RoleScheduleBadge.tsx';
export { RoleScheduleEditor } from './components/RoleScheduleEditor.tsx';
export { RuleModelsCell, type RuleModelsCellProps } from './components/RuleModelsCell.tsx';
export {
  TablePagination,
  usePagination,
  type TablePaginationProps,
  type UsePaginationReturn,
} from './components/TablePagination.tsx';
export {
  ActiveUsageFiltersBar,
  getActiveUsageFilters,
  UsageFilterControls,
  type UsageFilterState,
} from './components/UsageFilterBar.tsx';
export {
  UserLastActivity,
  UserPresenceStatus,
  type UserPresenceStatusProps,
} from './components/UserPresenceStatus.tsx';
export {
  ConfirmModal,
  CopyField,
  Drawer,
  ModelChips,
  ToastContainer,
  UsageBar,
} from './components/WorkspacePrimitives.tsx';

export {
  buildRouteHref,
  parseRouteFromPathname,
  parseRouteFromSearch,
  resolveLegacyQueryRedirect,
  ROUTE_NAMES,
  ROUTE_REGISTRY,
  serializeRouteToSearch,
  validateRouteIdParam,
  validateRouteTabParam,
  type RouteMeta,
} from './router/routeSchema.ts';
