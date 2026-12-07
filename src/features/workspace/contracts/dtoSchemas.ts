import { z } from 'zod';
import { AppError } from '@core/index.ts';

export const localizedTextDtoSchema = z.union([
  z.string(),
  z.tuple([z.string(), z.string()]),
]);

export const accountRoleDtoSchema = z.enum(['admin', 'manager', 'user']);
export const sourceTypeDtoSchema = z.enum(['local', 'internet']);
export const protocolTypeDtoSchema = z.enum(['openai', 'anthropic']);
export const privacyTypeDtoSchema = z.enum(['private', 'shared']);
export const accessRoleTypeDtoSchema = z.enum(['local', 'internet', 'mixed']);
export const cloudAuthMethodDtoSchema = z.enum(['api_key', 'oauth']);
export const ssoProviderDtoSchema = z.enum([
  'keycloak',
  'oidc',
  'saml',
  'okta',
  'entra',
  'authentik',
]);

export const userGroupDtoSchema = z.object({
  id: z.string().min(1),
  name: localizedTextDtoSchema,
  description: localizedTextDtoSchema,
  created_at: z.number(),
});

export const balanceLedgerEntryDtoSchema = z.object({
  time: z.number(),
  amount: z.number(),
  note: z.string(),
});

export const userAttributeDefDtoSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
});

export const userDtoSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  handle: z.string(),
  name: localizedTextDtoSchema,
  role: accountRoleDtoSchema,
  group_id: z.string(),
  active: z.boolean(),
  online: z.boolean(),
  last_activity: z.number(),
  last_login: z.number().nullable(),
  must_change_password: z.boolean().optional(),
  password: z.string().optional(),
  concurrency: z.number(),
  rpm: z.number(),
  balance: z.number(),
  ledger: z.array(balanceLedgerEntryDtoSchema),
  quotas: z
    .object({
      openai: z.number().nullable().optional(),
      anthropic: z.number().nullable().optional(),
    })
    .optional(),
  attributes: z.record(z.string(), z.string()),
  notes: z.string(),
  identity: z.boolean(),
  oidc_linked: z.boolean().optional(),
  rule_priority_order: z.array(z.string()).optional(),
  avatar: z.string().optional(),
  active_model_id: z.string().optional(),
  created_at: z.number(),
});

export const modelPricingDtoSchema = z.object({
  id: z.string().min(1),
  input: z.number().nullable(),
  output: z.number().nullable(),
  cache: z.number().nullable(),
  cache_write: z.number().nullable(),
});

export const localCapacityBenchmarkDtoSchema = z.object({
  tokens_per_sec: z.number(),
  max_concurrent_streams: z.number(),
  hourly_token_pool: z.number(),
  daily_token_pool: z.number(),
  last_tested_at: z.number(),
});

export const modelSourceDtoSchema = z.object({
  id: z.string().min(1),
  name: localizedTextDtoSchema,
  type: sourceTypeDtoSchema,
  protocol: protocolTypeDtoSchema,
  provider: z.string(),
  url: z.string(),
  custom: z.boolean().optional(),
  active: z.boolean(),
  healthy: z.boolean(),
  concurrency: z.number(),
  priority: z.number(),
  privacy: privacyTypeDtoSchema,
  models: z.array(modelPricingDtoSchema),
  created_at: z.number(),
  notes: z.string(),
  proxy: z.string(),
  credential: z.boolean(),
  auth_method: cloudAuthMethodDtoSchema.optional(),
  oauth_account_email: z.string().optional(),
  chat: z.boolean().optional(),
  capacity_benchmark: localCapacityBenchmarkDtoSchema.optional(),
});

export const roleAssignmentRuleDtoSchema = z.object({
  field: z.enum(['groupId', 'role', 'online', 'attribute']),
  attribute_id: z.string().optional(),
  value: z.string(),
});

export const localRoleLimitsDtoSchema = z.object({
  tier: z.enum(['light', 'standard', 'power', 'custom']),
  tokens_per_hour: z.number().nullable(),
  tokens_per_day: z.number().nullable(),
  max_requests_per_day: z.number().nullable().optional(),
  max_concurrent_per_user: z.number().nullable().optional(),
});

export const timeWindowSlotDtoSchema = z.object({
  start: z.string(),
  end: z.string(),
});

export const scheduleConditionDtoSchema = z.object({
  id: z.string().min(1),
  days_of_week: z.array(z.number().int().min(0).max(6)),
  all_day: z.boolean(),
  time_slots: z.array(timeWindowSlotDtoSchema),
});

export const roleScheduleDtoSchema = z.object({
  unlimited: z.boolean().optional(),
  start_date: z.string(),
  end_date: z.string(),
  repeat_enabled: z.boolean(),
  days_of_week: z.array(z.number().int().min(0).max(6)),
  time_slots: z.array(timeWindowSlotDtoSchema),
  conditions: z.array(scheduleConditionDtoSchema).optional(),
});

export const modelBudgetLimitDtoSchema = z.object({
  daily_usd: z.number().nullable().optional(),
  monthly_usd: z.number().nullable().optional(),
  daily_tokens: z.number().nullable().optional(),
});

export const accessRoleDtoSchema = z.object({
  id: z.string().min(1),
  name: localizedTextDtoSchema,
  type: accessRoleTypeDtoSchema,
  sources: z.array(z.string()),
  mode: z.enum(['all', 'pick']),
  models: z.array(z.string()),
  patterns: z.array(z.string()),
  priority: z.number().optional(),
  model_budgets: z.record(z.string(), modelBudgetLimitDtoSchema).optional(),
  five: z.number().nullable(),
  daily: z.number().nullable(),
  weekly: z.number().nullable(),
  monthly: z.number().nullable(),
  local_daily_requests: z.number().nullable(),
  local_weekly_requests: z.number().nullable(),
  local_limits: localRoleLimitsDtoSchema.optional(),
  local_priority_order: z.array(z.string()).optional(),
  member_priority_tiers: z.record(z.string(), z.number()).optional(),
  schedule: roleScheduleDtoSchema.optional(),
  rpm: z.number(),
  validity: z.number(),
  active: z.boolean(),
  notes: z.string(),
  assigned_group_ids: z.array(z.string()),
  assignment_rules: z.array(roleAssignmentRuleDtoSchema).optional(),
});

export const roleMembershipDtoSchema = z.object({
  id: z.string().min(1),
  user_id: z.string().min(1),
  role_id: z.string().min(1),
  expires_at: z.number(),
  rpm: z.number().nullable(),
  created_at: z.number(),
  via: z.enum(['direct', 'group', 'rule']),
});

export const apiKeyDtoSchema = z.object({
  id: z.string().min(1),
  user_id: z.string().min(1),
  role_id: z.string(),
  rule_models: z.record(z.string(), z.array(z.string())).optional(),
  name: z.string(),
  mode: z.enum(['all', 'pick']),
  models: z.array(z.string()),
  total: z.number().nullable(),
  five: z.number().nullable(),
  daily: z.number().nullable(),
  weekly: z.number().nullable(),
  active: z.boolean(),
  secret: z.string(),
  created_at: z.number(),
  expires_at: z.number().nullable(),
});

export const usageRecordDtoSchema = z.object({
  id: z.string().min(1),
  time: z.number(),
  user_id: z.string(),
  key_id: z.string(),
  role_id: z.string(),
  source_id: z.string(),
  model: z.string(),
  source_type: sourceTypeDtoSchema,
  input: z.number(),
  output: z.number(),
  cache: z.number(),
  cost: z.number(),
  latency: z.number(),
  status: z.union([z.literal(200), z.literal(429), z.literal(503)]),
  type: z.enum(['stream', 'sync']),
  kind: z.enum(['inference', 'compaction']),
  endpoint: z.string(),
  ip: z.string(),
});

export const auditEventDtoSchema = z.object({
  id: z.string().min(1),
  time: z.number(),
  actor_id: z.string().nullable(),
  email: z.string(),
  target_user_id: z.string().optional(),
  action: z.string(),
  summary: localizedTextDtoSchema,
  method: z.enum(['POST', 'PATCH', 'DELETE']),
  auth: z.enum(['password', 'emailOAuth', 'oidc', 'keycloak', 'saml']),
  result: z.enum(['success', 'denied', 'error']),
  duration: z.number(),
  ip: z.string(),
});

export const workspaceSettingsDtoSchema = z.object({
  site_name: z.string(),
  support: z.string(),
  timezone: z.string(),
  announcement: z.string(),
  agreement: z.string(),
  enforce_agreement: z.boolean(),
  errors: z.boolean(),
  compression: z.boolean(),
  five_hour_cap_flag: z.boolean(),
  registration: z.boolean(),
  password: z.boolean(),
  email_oauth: z.boolean(),
  email_domain: z.string().optional(),
  email_client: z.string().optional(),
  oidc: z.boolean(),
  sso_provider: ssoProviderDtoSchema.optional(),
  keycloak_realm: z.string().optional(),
  issuer: z.string().optional(),
  oidc_client: z.string().optional(),
  saml_metadata_url: z.string().optional(),
  session: z.number(),
  default_concurrency: z.number(),
  default_rpm: z.number(),
  gateway: z.string(),
  timeout: z.number(),
  retries: z.number(),
  payment: z.boolean(),
  currency: z.literal('USD'),
  smtp: z.boolean(),
  smtp_host: z.string(),
  smtp_port: z.number(),
  sender: z.string(),
  enable_local_models_slot: z.boolean(),
  enable_isolated_agents_slot: z.boolean(),
});

export const workspaceSnapshotDtoSchema = z.object({
  version: z.number(),
  groups: z.array(userGroupDtoSchema),
  users: z.array(userDtoSchema),
  sources: z.array(modelSourceDtoSchema),
  roles: z.array(accessRoleDtoSchema),
  memberships: z.array(roleMembershipDtoSchema),
  keys: z.array(apiKeyDtoSchema),
  usage: z.array(usageRecordDtoSchema),
  audit: z.array(auditEventDtoSchema),
  attributes: z.array(userAttributeDefDtoSchema),
  settings: workspaceSettingsDtoSchema,
});

export const loginResponseDtoSchema = z.object({
  access_token: z.string().optional(),
  user: userDtoSchema,
});

export type UserGroupDto = z.infer<typeof userGroupDtoSchema>;
export type UserDto = z.infer<typeof userDtoSchema>;
export type ModelSourceDto = z.infer<typeof modelSourceDtoSchema>;
export type AccessRoleDto = z.infer<typeof accessRoleDtoSchema>;
export type RoleMembershipDto = z.infer<typeof roleMembershipDtoSchema>;
export type ApiKeyDto = z.infer<typeof apiKeyDtoSchema>;
export type UsageRecordDto = z.infer<typeof usageRecordDtoSchema>;
export type AuditEventDto = z.infer<typeof auditEventDtoSchema>;
export type WorkspaceSettingsDto = z.infer<typeof workspaceSettingsDtoSchema>;
export type WorkspaceSnapshotDto = z.infer<typeof workspaceSnapshotDtoSchema>;
export type LoginResponseDto = z.infer<typeof loginResponseDtoSchema>;

export function parseContract<T>(schema: z.ZodType<T>, input: unknown, label: string): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError({
      code: 'VALIDATION',
      message: `Contract validation failed for ${label}.`,
      details: {
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
  }
  return result.data;
}
