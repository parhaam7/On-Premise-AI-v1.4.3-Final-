/**
 * Centralized Sub2api-compatible REST endpoint map.
 * Server DAL calls resolve against serverEnv.API_BASE_URL; browser calls resolve against publicEnv.NEXT_PUBLIC_API_BASE_URL.
 */
export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    me: '/auth/me',
    changePassword: '/auth/change-password',
  },
  workspace: {
    snapshot: '/admin/workspace/snapshot',
    backupExport: '/admin/backup/export',
    backupImport: '/admin/backup/import',
  },
  rules: {
    list: '/admin/rules',
    detail: (id: string) => `/admin/rules/${encodeURIComponent(id)}`,
    members: (id: string) => `/admin/rules/${encodeURIComponent(id)}/members`,
    memberDetail: (id: string, memberId: string) =>
      `/admin/rules/${encodeURIComponent(id)}/members/${encodeURIComponent(memberId)}`,
    priority: (id: string) => `/admin/rules/${encodeURIComponent(id)}/priority`,
  },
  models: {
    list: '/admin/accounts',
    detail: (id: string) => `/admin/accounts/${encodeURIComponent(id)}`,
    testConnection: (id: string) => `/admin/accounts/${encodeURIComponent(id)}/test`,
    calibrate: (id: string) => `/admin/accounts/${encodeURIComponent(id)}/calibrate`,
    available: '/admin/models/available',
  },
  users: {
    list: '/admin/users',
    detail: (id: string) => `/admin/users/${encodeURIComponent(id)}`,
    balance: (id: string) => `/admin/users/${encodeURIComponent(id)}/balance`,
    groups: '/admin/groups',
    groupDetail: (id: string) => `/admin/groups/${encodeURIComponent(id)}`,
    attributes: '/admin/user-attributes',
  },
  keys: {
    adminList: '/admin/api-keys',
    adminDetail: (id: string) => `/admin/api-keys/${encodeURIComponent(id)}`,
    selfList: '/keys',
    selfDetail: (id: string) => `/keys/${encodeURIComponent(id)}`,
  },
  usage: {
    adminList: '/admin/usage',
    selfList: '/usage',
  },
  audit: {
    list: '/admin/audit',
  },
  settings: {
    workspace: '/admin/settings',
  },
} as const;
