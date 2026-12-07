import type {
  AccessRole,
  ApiKey,
  AppDatabase,
  AuditEvent,
  ModelSource,
  RoleMembership,
  UsageRecord,
  User,
  UserGroup,
  WorkspaceSettings,
} from '../domain/types.ts';
import type {
  AccessRoleDto,
  ApiKeyDto,
  AuditEventDto,
  ModelSourceDto,
  RoleMembershipDto,
  UsageRecordDto,
  UserDto,
  UserGroupDto,
  WorkspaceSettingsDto,
  WorkspaceSnapshotDto,
} from '../contracts/dtoSchemas.ts';

export function mapGroupDtoToDomain(dto: UserGroupDto): UserGroup {
  return {
    id: dto.id,
    name: dto.name,
    description: dto.description,
    created: dto.created_at,
  };
}

export function mapGroupDomainToDto(group: UserGroup): UserGroupDto {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    created_at: group.created,
  };
}

export function mapUserDtoToDomain(dto: UserDto): User {
  return {
    id: dto.id,
    email: dto.email,
    handle: dto.handle,
    name: dto.name,
    role: dto.role,
    groupId: dto.group_id,
    active: dto.active,
    online: dto.online,
    lastActivity: dto.last_activity,
    lastLogin: dto.last_login,
    mustChangePassword: dto.must_change_password,
    password: dto.password ?? '',
    concurrency: dto.concurrency,
    rpm: dto.rpm,
    balance: dto.balance,
    ledger: dto.ledger,
    quotas: dto.quotas,
    attributes: dto.attributes,
    notes: dto.notes,
    identity: dto.identity,
    oidcLinked: dto.oidc_linked,
    rulePriorityOrder: dto.rule_priority_order,
    avatar: dto.avatar,
    activeModelId: dto.active_model_id,
    created: dto.created_at,
  };
}

export function mapUserDomainToDto(user: User, includePassword = false): UserDto {
  return {
    id: user.id,
    email: user.email,
    handle: user.handle,
    name: user.name,
    role: user.role,
    group_id: user.groupId,
    active: user.active,
    online: user.online,
    last_activity: user.lastActivity,
    last_login: user.lastLogin,
    must_change_password: user.mustChangePassword,
    password: includePassword ? user.password : undefined,
    concurrency: user.concurrency,
    rpm: user.rpm,
    balance: user.balance,
    ledger: user.ledger,
    quotas: user.quotas,
    attributes: user.attributes,
    notes: user.notes,
    identity: user.identity,
    oidc_linked: user.oidcLinked,
    rule_priority_order: user.rulePriorityOrder,
    avatar: user.avatar,
    active_model_id: user.activeModelId,
    created_at: user.created,
  };
}

export function mapSourceDtoToDomain(dto: ModelSourceDto): ModelSource {
  return {
    id: dto.id,
    name: dto.name,
    type: dto.type,
    protocol: dto.protocol,
    provider: dto.provider,
    url: dto.url,
    custom: dto.custom,
    active: dto.active,
    healthy: dto.healthy,
    concurrency: dto.concurrency,
    priority: dto.priority,
    privacy: dto.privacy,
    models: dto.models.map((m) => ({
      id: m.id,
      input: m.input,
      output: m.output,
      cache: m.cache,
      cacheWrite: m.cache_write,
    })),
    created: dto.created_at,
    notes: dto.notes,
    proxy: dto.proxy,
    credential: dto.credential,
    authMethod: dto.auth_method,
    oauthAccountEmail: dto.oauth_account_email,
    chat: dto.chat,
    capacityBenchmark: dto.capacity_benchmark
      ? {
          tokensPerSec: dto.capacity_benchmark.tokens_per_sec,
          maxConcurrentStreams: dto.capacity_benchmark.max_concurrent_streams,
          hourlyTokenPool: dto.capacity_benchmark.hourly_token_pool,
          dailyTokenPool: dto.capacity_benchmark.daily_token_pool,
          lastTestedAt: dto.capacity_benchmark.last_tested_at,
        }
      : undefined,
  };
}

export function mapSourceDomainToDto(source: ModelSource): ModelSourceDto {
  return {
    id: source.id,
    name: source.name,
    type: source.type,
    protocol: source.protocol,
    provider: source.provider,
    url: source.url,
    custom: source.custom,
    active: source.active,
    healthy: source.healthy,
    concurrency: source.concurrency,
    priority: source.priority,
    privacy: source.privacy,
    models: source.models.map((m) => ({
      id: m.id,
      input: m.input,
      output: m.output,
      cache: m.cache,
      cache_write: m.cacheWrite,
    })),
    created_at: source.created,
    notes: source.notes,
    proxy: source.proxy,
    credential: source.credential,
    auth_method: source.authMethod,
    oauth_account_email: source.oauthAccountEmail,
    chat: source.chat,
    capacity_benchmark: source.capacityBenchmark
      ? {
          tokens_per_sec: source.capacityBenchmark.tokensPerSec,
          max_concurrent_streams: source.capacityBenchmark.maxConcurrentStreams,
          hourly_token_pool: source.capacityBenchmark.hourlyTokenPool,
          daily_token_pool: source.capacityBenchmark.dailyTokenPool,
          last_tested_at: source.capacityBenchmark.lastTestedAt,
        }
      : undefined,
  };
}

export function mapRoleDtoToDomain(dto: AccessRoleDto): AccessRole {
  return {
    id: dto.id,
    name: dto.name,
    type: dto.type,
    sources: dto.sources,
    mode: dto.mode,
    models: dto.models,
    patterns: dto.patterns,
    priority: dto.priority,
    modelBudgets: dto.model_budgets
      ? Object.fromEntries(
          Object.entries(dto.model_budgets).map(([k, v]) => [
            k,
            {
              dailyUsd: v.daily_usd,
              monthlyUsd: v.monthly_usd,
              dailyTokens: v.daily_tokens,
            },
          ])
        )
      : undefined,
    five: dto.five,
    daily: dto.daily,
    weekly: dto.weekly,
    monthly: dto.monthly,
    localDailyRequests: dto.local_daily_requests,
    localWeeklyRequests: dto.local_weekly_requests,
    localLimits: dto.local_limits
      ? {
          tier: dto.local_limits.tier,
          tokensPerHour: dto.local_limits.tokens_per_hour,
          tokensPerDay: dto.local_limits.tokens_per_day,
          maxRequestsPerDay: dto.local_limits.max_requests_per_day,
          maxConcurrentPerUser: dto.local_limits.max_concurrent_per_user,
        }
      : undefined,
    localPriorityOrder: dto.local_priority_order,
    memberPriorityTiers: dto.member_priority_tiers,
    schedule: dto.schedule
      ? {
          unlimited: dto.schedule.unlimited,
          startDate: dto.schedule.start_date,
          endDate: dto.schedule.end_date,
          repeatEnabled: dto.schedule.repeat_enabled,
          daysOfWeek: dto.schedule.days_of_week,
          timeSlots: dto.schedule.time_slots,
          conditions: dto.schedule.conditions?.map((c) => ({
            id: c.id,
            daysOfWeek: c.days_of_week,
            allDay: c.all_day,
            timeSlots: c.time_slots,
          })),
        }
      : undefined,
    rpm: dto.rpm,
    validity: dto.validity,
    active: dto.active,
    notes: dto.notes,
    assignedGroupIds: dto.assigned_group_ids,
    assignmentRules: dto.assignment_rules?.map((r) => ({
      field: r.field,
      attributeId: r.attribute_id,
      value: r.value,
    })),
  };
}

export function mapRoleDomainToDto(role: AccessRole): AccessRoleDto {
  return {
    id: role.id,
    name: role.name,
    type: role.type,
    sources: role.sources,
    mode: role.mode,
    models: role.models,
    patterns: role.patterns,
    priority: role.priority,
    model_budgets: role.modelBudgets
      ? Object.fromEntries(
          Object.entries(role.modelBudgets).map(([k, v]) => [
            k,
            {
              daily_usd: v.dailyUsd,
              monthly_usd: v.monthlyUsd,
              daily_tokens: v.dailyTokens,
            },
          ])
        )
      : undefined,
    five: role.five,
    daily: role.daily,
    weekly: role.weekly,
    monthly: role.monthly,
    local_daily_requests: role.localDailyRequests,
    local_weekly_requests: role.localWeeklyRequests,
    local_limits: role.localLimits
      ? {
          tier: role.localLimits.tier,
          tokens_per_hour: role.localLimits.tokensPerHour,
          tokens_per_day: role.localLimits.tokensPerDay,
          max_requests_per_day: role.localLimits.maxRequestsPerDay,
          max_concurrent_per_user: role.localLimits.maxConcurrentPerUser,
        }
      : undefined,
    local_priority_order: role.localPriorityOrder,
    member_priority_tiers: role.memberPriorityTiers,
    schedule: role.schedule
      ? {
          unlimited: role.schedule.unlimited,
          start_date: role.schedule.startDate,
          end_date: role.schedule.endDate,
          repeat_enabled: role.schedule.repeatEnabled,
          days_of_week: role.schedule.daysOfWeek,
          time_slots: role.schedule.timeSlots,
          conditions: role.schedule.conditions?.map((c) => ({
            id: c.id,
            days_of_week: c.daysOfWeek,
            all_day: c.allDay,
            time_slots: c.timeSlots,
          })),
        }
      : undefined,
    rpm: role.rpm,
    validity: role.validity,
    active: role.active,
    notes: role.notes,
    assigned_group_ids: role.assignedGroupIds,
    assignment_rules: role.assignmentRules?.map((r) => ({
      field: r.field,
      attribute_id: r.attributeId,
      value: r.value,
    })),
  };
}

export function mapMembershipDtoToDomain(dto: RoleMembershipDto): RoleMembership {
  return {
    id: dto.id,
    user: dto.user_id,
    roleId: dto.role_id,
    expires: dto.expires_at,
    rpm: dto.rpm,
    created: dto.created_at,
    via: dto.via,
  };
}

export function mapMembershipDomainToDto(m: RoleMembership): RoleMembershipDto {
  return {
    id: m.id,
    user_id: m.user,
    role_id: m.roleId,
    expires_at: m.expires,
    rpm: m.rpm,
    created_at: m.created,
    via: m.via,
  };
}

export function mapKeyDtoToDomain(dto: ApiKeyDto): ApiKey {
  return {
    id: dto.id,
    user: dto.user_id,
    roleId: dto.role_id,
    ruleModels: dto.rule_models,
    name: dto.name,
    mode: dto.mode,
    models: dto.models,
    total: dto.total,
    five: dto.five,
    daily: dto.daily,
    weekly: dto.weekly,
    active: dto.active,
    secret: dto.secret,
    created: dto.created_at,
    expires: dto.expires_at,
  };
}

export function mapKeyDomainToDto(key: ApiKey): ApiKeyDto {
  return {
    id: key.id,
    user_id: key.user,
    role_id: key.roleId,
    rule_models: key.ruleModels,
    name: key.name,
    mode: key.mode,
    models: key.models,
    total: key.total,
    five: key.five,
    daily: key.daily,
    weekly: key.weekly,
    active: key.active,
    secret: key.secret,
    created_at: key.created,
    expires_at: key.expires,
  };
}

export function mapUsageDtoToDomain(dto: UsageRecordDto): UsageRecord {
  return {
    id: dto.id,
    time: dto.time,
    user: dto.user_id,
    key: dto.key_id,
    roleId: dto.role_id,
    source: dto.source_id,
    model: dto.model,
    sourceType: dto.source_type,
    input: dto.input,
    output: dto.output,
    cache: dto.cache,
    cost: dto.cost,
    latency: dto.latency,
    status: dto.status,
    type: dto.type,
    kind: dto.kind,
    endpoint: dto.endpoint,
    ip: dto.ip,
  };
}

export function mapUsageDomainToDto(row: UsageRecord): UsageRecordDto {
  return {
    id: row.id,
    time: row.time,
    user_id: row.user,
    key_id: row.key,
    role_id: row.roleId,
    source_id: row.source,
    model: row.model,
    source_type: row.sourceType,
    input: row.input,
    output: row.output,
    cache: row.cache,
    cost: row.cost,
    latency: row.latency,
    status: row.status,
    type: row.type,
    kind: row.kind,
    endpoint: row.endpoint,
    ip: row.ip,
  };
}

export function mapAuditDtoToDomain(dto: AuditEventDto): AuditEvent {
  return {
    id: dto.id,
    time: dto.time,
    actor: dto.actor_id,
    email: dto.email,
    targetUserId: dto.target_user_id,
    action: dto.action,
    summary: dto.summary,
    method: dto.method,
    auth: dto.auth,
    result: dto.result,
    duration: dto.duration,
    ip: dto.ip,
  };
}

export function mapAuditDomainToDto(evt: AuditEvent): AuditEventDto {
  return {
    id: evt.id,
    time: evt.time,
    actor_id: evt.actor,
    email: evt.email,
    target_user_id: evt.targetUserId,
    action: evt.action,
    summary: evt.summary,
    method: evt.method,
    auth: evt.auth,
    result: evt.result,
    duration: evt.duration,
    ip: evt.ip,
  };
}

export function mapSettingsDtoToDomain(dto: WorkspaceSettingsDto): WorkspaceSettings {
  return {
    siteName: dto.site_name,
    support: dto.support,
    timezone: dto.timezone,
    announcement: dto.announcement,
    agreement: dto.agreement,
    enforceAgreement: dto.enforce_agreement,
    errors: dto.errors,
    compression: dto.compression,
    fiveHourCapFlag: dto.five_hour_cap_flag,
    registration: dto.registration,
    password: dto.password,
    emailOAuth: dto.email_oauth,
    emailDomain: dto.email_domain,
    emailClient: dto.email_client,
    oidc: dto.oidc,
    ssoProvider: dto.sso_provider,
    keycloakRealm: dto.keycloak_realm,
    issuer: dto.issuer,
    oidcClient: dto.oidc_client,
    samlMetadataUrl: dto.saml_metadata_url,
    session: dto.session,
    defaultConcurrency: dto.default_concurrency,
    defaultRpm: dto.default_rpm,
    gateway: dto.gateway,
    timeout: dto.timeout,
    retries: dto.retries,
    payment: dto.payment,
    currency: dto.currency,
    smtp: dto.smtp,
    smtpHost: dto.smtp_host,
    smtpPort: dto.smtp_port,
    sender: dto.sender,
    enableLocalModelsSlot: dto.enable_local_models_slot,
    enableIsolatedAgentsSlot: dto.enable_isolated_agents_slot,
  };
}

export function mapSettingsDomainToDto(settings: WorkspaceSettings): WorkspaceSettingsDto {
  return {
    site_name: settings.siteName,
    support: settings.support,
    timezone: settings.timezone,
    announcement: settings.announcement,
    agreement: settings.agreement,
    enforce_agreement: settings.enforceAgreement,
    errors: settings.errors,
    compression: settings.compression,
    five_hour_cap_flag: settings.fiveHourCapFlag,
    registration: settings.registration,
    password: settings.password,
    email_oauth: settings.emailOAuth,
    email_domain: settings.emailDomain,
    email_client: settings.emailClient,
    oidc: settings.oidc,
    sso_provider: settings.ssoProvider,
    keycloak_realm: settings.keycloakRealm,
    issuer: settings.issuer,
    oidc_client: settings.oidcClient,
    saml_metadata_url: settings.samlMetadataUrl,
    session: settings.session,
    default_concurrency: settings.defaultConcurrency,
    default_rpm: settings.defaultRpm,
    gateway: settings.gateway,
    timeout: settings.timeout,
    retries: settings.retries,
    payment: settings.payment,
    currency: settings.currency,
    smtp: settings.smtp,
    smtp_host: settings.smtpHost,
    smtp_port: settings.smtpPort,
    sender: settings.sender,
    enable_local_models_slot: settings.enableLocalModelsSlot,
    enable_isolated_agents_slot: settings.enableIsolatedAgentsSlot,
  };
}

export function mapSnapshotDtoToDomain(dto: WorkspaceSnapshotDto): AppDatabase {
  return {
    version: dto.version,
    groups: dto.groups.map(mapGroupDtoToDomain),
    users: dto.users.map(mapUserDtoToDomain),
    sources: dto.sources.map(mapSourceDtoToDomain),
    roles: dto.roles.map(mapRoleDtoToDomain),
    memberships: dto.memberships.map(mapMembershipDtoToDomain),
    keys: dto.keys.map(mapKeyDtoToDomain),
    usage: dto.usage.map(mapUsageDtoToDomain),
    audit: dto.audit.map(mapAuditDtoToDomain),
    attributes: dto.attributes,
    settings: mapSettingsDtoToDomain(dto.settings),
  };
}

export function mapSnapshotDomainToDto(db: AppDatabase, includePasswords = false): WorkspaceSnapshotDto {
  return {
    version: db.version,
    groups: db.groups.map(mapGroupDomainToDto),
    users: db.users.map((u) => mapUserDomainToDto(u, includePasswords)),
    sources: db.sources.map(mapSourceDomainToDto),
    roles: db.roles.map(mapRoleDomainToDto),
    memberships: db.memberships.map(mapMembershipDomainToDto),
    keys: db.keys.map(mapKeyDomainToDto),
    usage: db.usage.map(mapUsageDomainToDto),
    audit: db.audit.map(mapAuditDomainToDto),
    attributes: db.attributes,
    settings: mapSettingsDomainToDto(db.settings),
  };
}
