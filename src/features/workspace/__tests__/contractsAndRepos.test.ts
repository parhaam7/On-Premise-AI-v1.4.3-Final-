import { describe, expect, it, vi } from 'vitest';
import {
  AppError,
  createHttpClient,
  createInMemoryAuthTokenProvider,
} from '@core/index.ts';
import { createSeedDatabase, DEMO_PASSWORD } from '../domain/seed.ts';
import {
  buildRouteHref,
  createHttpRepositories,
  createMockRepositories,
  mapSnapshotDomainToDto,
  mapSnapshotDtoToDomain,
  MockWorkspaceStore,
  parseContract,
  parseRouteFromPathname,
  parseRouteFromSearch,
  resolveLegacyQueryRedirect,
  serializeRouteToSearch,
  userDtoSchema,
  validateRouteIdParam,
  validateRouteTabParam,
  workspaceSnapshotDtoSchema,
} from '../index.ts';

describe('@features/workspace Real-Data Contract & Mapper Tests', () => {
  it('validates the full seed snapshot through snake_case Zod schemas and round-trips bidirectionally', () => {
    const seed = createSeedDatabase(1_760_000_000_000);
    const dto = mapSnapshotDomainToDto(seed);

    // Ensure snake_case wire properties exist on DTOs
    expect(dto.settings.site_name).toBe(seed.settings.siteName);
    expect(dto.users[0]?.group_id).toBe(seed.users[0]?.groupId);
    expect(dto.keys[0]?.role_id).toBe(seed.keys[0]?.roleId);

    const parsedDto = parseContract(workspaceSnapshotDtoSchema, dto, 'seed-snapshot');
    const restored = mapSnapshotDtoToDomain(parsedDto);

    expect(restored.version).toBe(seed.version);
    expect(restored.users).toHaveLength(seed.users.length);
    expect(restored.roles).toHaveLength(seed.roles.length);
    expect(restored.sources).toHaveLength(seed.sources.length);
    expect(restored.keys).toHaveLength(seed.keys.length);
    expect(restored.usage).toHaveLength(seed.usage.length);
    expect(restored.audit).toHaveLength(seed.audit.length);
    expect(restored.settings.siteName).toBe(seed.settings.siteName);
    expect(restored.settings.gateway).toBe(seed.settings.gateway);
  });

  it('rejects malformed DTO payloads with typed AppError(code=VALIDATION)', () => {
    const badUser = {
      id: 'u-bad',
      email: 'not-an-email',
      handle: 'bad',
      name: 'Bad User',
      role: 'super-hacker',
      group_id: 'grp-eng',
      active: true,
      online: false,
      last_activity: -1,
      last_login: null,
      concurrency: 1,
      rpm: 10,
      balance: 0,
      ledger: [],
      attributes: {},
      notes: '',
      identity: true,
      created: 1000,
    };

    try {
      parseContract(userDtoSchema, badUser, 'user-dto');
      expect.fail('Expected parseContract to throw AppError');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(AppError);
      if (error instanceof AppError) {
        expect(error.code).toBe('VALIDATION');
        expect(error.retryable).toBe(false);
      }
    }
  });
});

describe('@features/workspace URL Search-Param Router Validation', () => {
  it('parses valid route search params and serializes cleanly', () => {
    expect(parseRouteFromSearch('?page=user-detail&id=sara&tab=usage')).toEqual({
      page: 'user-detail',
      id: 'sara',
      tab: 'usage',
    });
    expect(serializeRouteToSearch({ page: 'dashboard' })).toBe('');
    expect(serializeRouteToSearch({ page: 'roles' })).toBe('?page=roles');
    expect(serializeRouteToSearch({ page: 'role-detail', id: 'role-cloud' })).toBe(
      '?page=role-detail&id=role-cloud'
    );
  });

  it('falls back safely to dashboard on untrusted or malformed route parameters', () => {
    expect(parseRouteFromSearch('?page=javascript:alert(1)')).toEqual({ page: 'dashboard' });
    expect(parseRouteFromSearch('?page=__proto__')).toEqual({ page: 'dashboard' });
    expect(parseRouteFromSearch('')).toEqual({ page: 'dashboard' });
  });

  it('builds canonical App Router hrefs, parses pathnames, and redirects legacy SPA query URLs', () => {
    expect(buildRouteHref('dashboard')).toBe('/');
    expect(buildRouteHref('roles')).toBe('/roles');
    expect(buildRouteHref('role-wizard')).toBe('/roles/new');
    expect(buildRouteHref('role-wizard', 'role-cloud')).toBe('/roles/role-cloud/edit');
    expect(buildRouteHref('role-detail', 'role-cloud')).toBe('/roles/role-cloud');
    expect(buildRouteHref('user-detail', 'sara')).toBe('/users/sara');
    expect(buildRouteHref('usage', 'key-1')).toBe('/usage?id=key-1');
    expect(buildRouteHref('keys', undefined, 'create')).toBe('/keys?tab=create');

    expect(parseRouteFromPathname('/roles/role-cloud')).toEqual({
      page: 'role-detail',
      id: 'role-cloud',
    });
    expect(parseRouteFromPathname('/roles/role-cloud/edit')).toEqual({
      page: 'role-wizard',
      id: 'role-cloud',
    });
    expect(parseRouteFromPathname('/roles/new')).toEqual({ page: 'role-wizard' });
    expect(parseRouteFromPathname('/users/sara')).toEqual({ page: 'user-detail', id: 'sara' });
    expect(parseRouteFromPathname('/models/src-cloud')).toEqual({
      page: 'model-detail',
      id: 'src-cloud',
    });

    expect(resolveLegacyQueryRedirect({ page: 'roles' })).toBe('/roles');
    expect(resolveLegacyQueryRedirect({ page: 'user-detail', id: 'sara' })).toBe('/users/sara');
    expect(resolveLegacyQueryRedirect({ page: 'role-wizard', id: 'role-cloud' })).toBe(
      '/roles/role-cloud/edit'
    );
    expect(resolveLegacyQueryRedirect({ page: 'dashboard' })).toBe('/');
    expect(resolveLegacyQueryRedirect({})).toBeNull();

    expect(validateRouteIdParam('role-cloud')).toBe('role-cloud');
    expect(validateRouteIdParam('../etc/passwd')).toBeNull();
    expect(validateRouteTabParam('create')).toBe('create');
    expect(validateRouteTabParam('javascript:alert(1)')).toBeUndefined();
  });
});

describe('@features/workspace Stateful Mock Backend & Repositories', () => {
  it('supports filtering, pagination, CRUD snapshot persistence, and deterministic reset', async () => {
    const store = new MockWorkspaceStore({ persistDemoState: false, latencyMs: 0 });
    const authTokens = createInMemoryAuthTokenProvider();
    const repos = createMockRepositories(store, authTokens);

    const initial = await repos.workspace.getSnapshot();
    expect(initial.users.length).toBeGreaterThan(5);

    // Filtering & pagination on users
    const filteredUsers = await repos.workspace.listUsers({ search: 'sara', page: 1, pageSize: 5 });
    expect(filteredUsers.items.some((u) => u.id === 'sara')).toBe(true);
    expect(filteredUsers.totalItems).toBeGreaterThanOrEqual(1);

    // Filtering on rules
    const cloudRules = await repos.workspace.listRules({ type: 'internet' });
    expect(cloudRules.items.every((r) => r.type === 'internet')).toBe(true);

    // Settings mutation persists in store
    const updatedSettings = await repos.workspace.updateSettings({ siteName: 'Acme AI Plane' });
    expect(updatedSettings.siteName).toBe('Acme AI Plane');
    const afterUpdate = await repos.workspace.getSnapshot();
    expect(afterUpdate.settings.siteName).toBe('Acme AI Plane');

    // Deterministic reset restores original seed
    const resetDb = await repos.workspace.resetWorkspace();
    expect(resetDb.settings.siteName).toBe('Dide Negar AI Management');
  });

  it('simulates empty, error, and AbortSignal cancellation states cleanly', async () => {
    const store = new MockWorkspaceStore({ persistDemoState: false, latencyMs: 0 });
    const authTokens = createInMemoryAuthTokenProvider();
    const repos = createMockRepositories(store, authTokens);

    // Empty mode
    store.setSimulationMode('empty');
    const emptySnapshot = await repos.workspace.getSnapshot();
    expect(emptySnapshot.roles).toHaveLength(0);
    expect(emptySnapshot.usage).toHaveLength(0);

    // Error mode
    store.setSimulationMode('error');
    await expect(repos.workspace.getSnapshot()).rejects.toMatchObject({
      code: 'SERVER',
      retryable: true,
    });

    // AbortSignal cancellation
    store.setSimulationMode('normal');
    const controller = new AbortController();
    controller.abort();
    await expect(repos.workspace.getSnapshot(controller.signal)).rejects.toMatchObject({
      code: 'TIMEOUT',
    });
  });

  it('authenticates users in MockAuthRepository and stores session token in memory only', async () => {
    const store = new MockWorkspaceStore({ persistDemoState: false, latencyMs: 0 });
    const authTokens = createInMemoryAuthTokenProvider();
    const repos = createMockRepositories(store, authTokens);

    const bad = await repos.auth.login({
      email: 'sara@onprem.example',
      password: 'wrong-password',
      method: 'password',
    });
    expect(bad.ok).toBe(false);

    const good = await repos.auth.login({
      email: 'sara@onprem.example',
      password: DEMO_PASSWORD,
      method: 'password',
    });
    expect(good.ok).toBe(true);
    expect(good.user?.id).toBe('sara');
    expect(authTokens.getAccessToken()).toBeTruthy();

    await repos.auth.logout();
    expect(authTokens.getAccessToken()).toBeNull();
  });
});

describe('@features/workspace HttpRepositories (Sub2api wire contracts)', () => {
  it('fetches and parses snake_case snapshot DTOs and rejects corrupted payloads', async () => {
    const seed = createSeedDatabase(1_760_000_000_000);
    const wirePayload = mapSnapshotDomainToDto(seed);
    const authTokens = createInMemoryAuthTokenProvider();

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith('/workspace/snapshot')) {
        return new Response(JSON.stringify(wirePayload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ invalid: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const http = createHttpClient({
      baseUrl: 'https://api.example.com/v1',
      authTokenProvider: authTokens,
      fetchImpl: fetchMock,
    });
    const repos = createHttpRepositories(http, authTokens);

    const snapshot = await repos.workspace.getSnapshot();
    expect(snapshot.settings.siteName).toBe(seed.settings.siteName);
    expect(snapshot.users).toHaveLength(seed.users.length);

    // Corrupted response from /admin/rules triggers VALIDATION error
    await expect(repos.workspace.listRules()).rejects.toMatchObject({
      code: 'VALIDATION',
    });
  });

  it('executes full entity CRUD (rules, models, users, keys) in MockRepositories and HttpRepositories', async () => {
    const store = new MockWorkspaceStore({ persistDemoState: false, latencyMs: 0 });
    const authTokens = createInMemoryAuthTokenProvider();
    const mockRepos = createMockRepositories(store, authTokens);

    const seed = await mockRepos.workspace.getSnapshot();
    const firstRule = seed.roles[0];
    const firstSource = seed.sources[0];
    const firstUser = seed.users[0];
    const firstKey = seed.keys[0];
    if (!firstRule || !firstSource || !firstUser || !firstKey) {
      throw new Error('Expected seeded entities');
    }

    // Mock CRUD round-trip
    const createdRule = await mockRepos.workspace.upsertRule({
      ...firstRule,
      id: 'role-test-crud',
      name: ['Test CRUD Rule', 'قانون تست'],
    });
    expect(createdRule.id).toBe('role-test-crud');
    await mockRepos.workspace.deleteRule('role-test-crud');
    expect((await mockRepos.workspace.getSnapshot()).roles.some((r) => r.id === 'role-test-crud')).toBe(
      false
    );

    const createdSource = await mockRepos.workspace.upsertModelSource({
      ...firstSource,
      id: 'src-test-crud',
      name: 'Test CRUD Source',
    });
    expect(createdSource.id).toBe('src-test-crud');
    await mockRepos.workspace.deleteModelSource('src-test-crud');
    expect(
      (await mockRepos.workspace.getSnapshot()).sources.some((s) => s.id === 'src-test-crud')
    ).toBe(false);

    const createdUser = await mockRepos.workspace.upsertUser({
      ...firstUser,
      id: 'usr-test-crud',
      email: 'crud.user@onprem.example',
    });
    expect(createdUser.id).toBe('usr-test-crud');
    await mockRepos.workspace.deleteUser('usr-test-crud');
    expect((await mockRepos.workspace.getSnapshot()).users.some((u) => u.id === 'usr-test-crud')).toBe(
      false
    );

    const createdKey = await mockRepos.workspace.upsertKey({
      ...firstKey,
      id: 'key-test-crud',
      name: 'Test CRUD Key',
    });
    expect(createdKey.id).toBe('key-test-crud');
    await mockRepos.workspace.deleteKey('key-test-crud');
    expect((await mockRepos.workspace.getSnapshot()).keys.some((k) => k.id === 'key-test-crud')).toBe(
      false
    );

    // HTTP CRUD wire contract verification
    const requests: Array<{ url: string; method: string }> = [];
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      requests.push({ url, method });
      if (method === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      return new Response(typeof init?.body === 'string' ? init.body : '{}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const http = createHttpClient({
      baseUrl: 'https://api.example.com/v1',
      authTokenProvider: authTokens,
      fetchImpl: fetchMock,
    });
    const httpRepos = createHttpRepositories(http, authTokens);

    const httpRule = await httpRepos.workspace.upsertRule({ ...firstRule, id: 'role-http-1' });
    expect(httpRule.id).toBe('role-http-1');
    await httpRepos.workspace.deleteRule('role-http-1');

    const httpSource = await httpRepos.workspace.upsertModelSource({
      ...firstSource,
      id: 'src-http-1',
    });
    expect(httpSource.id).toBe('src-http-1');
    await httpRepos.workspace.deleteModelSource('src-http-1');

    const httpUser = await httpRepos.workspace.upsertUser({ ...firstUser, id: 'usr-http-1' });
    expect(httpUser.id).toBe('usr-http-1');
    await httpRepos.workspace.deleteUser('usr-http-1');

    const httpKey = await httpRepos.workspace.upsertKey({ ...firstKey, id: 'key-http-1' });
    expect(httpKey.id).toBe('key-http-1');
    await httpRepos.workspace.deleteKey('key-http-1');

    expect(requests.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
      'PUT /v1/admin/rules/role-http-1',
      'DELETE /v1/admin/rules/role-http-1',
      'PUT /v1/admin/accounts/src-http-1',
      'DELETE /v1/admin/accounts/src-http-1',
      'PUT /v1/admin/users/usr-http-1',
      'DELETE /v1/admin/users/usr-http-1',
      'PUT /v1/admin/api-keys/key-http-1',
      'DELETE /v1/admin/api-keys/key-http-1',
    ]);
  });
});
