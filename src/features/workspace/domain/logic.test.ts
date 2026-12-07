import { describe, expect, it } from 'vitest';
import { createSeedDatabase, DAY, MINUTE } from './seed.ts';
import {
  buildAuditCsv,
  buildInitialRuleModelSelection,
  buildTimeSeriesBuckets,
  buildUsersClipboardTsv,
  computeLocalCapacityLoad,
  computeNiceChartMax,
  computeRuleBudgetSummary,
  computeTotals,
  deriveRoleType,
  estimateLocalCapacity,
  estimateTokensForUsd,
  evaluateRoleSchedule,
  formatRoleScheduleSummary,
  getDashboardInsights,
  getKeyModels,
  getKeyRuleIds,
  getMemberCloudSpend,
  getMemberLocalTokens,
  getPeriodBounds,
  getRoleModels,
  getRoleStats,
  getUniqueAvailableModelsCatalog,
  getUserAuditEvents,
  getUserModelAccessRows,
  getUserTotalAllocatedBudget,
  groupMembersByPriorityTier,
  isValidHttpUrl,
  matchModelPattern,
  matchUsersForRoleAssignment,
  movePriorityItem,
  moveRolePriority,
  paginateItems,
  reconcileLocalPriorityOrder,
  reconcileMemberPriorityTiers,
  refreshStaleTelemetry,
  sanitizeCsvCell,
  setMemberPriorityTier,
  sortRolesByPriority,
  sortUserRolesByPriority,
  validateRoleSchedule,
  validateTimeSlots,
} from './logic.ts';

describe('Domain Logic & Rules Engine', () => {
  it('matchModelPattern supports wildcards and case-insensitive exact match', () => {
    expect(matchModelPattern('claude-*', 'claude-sonnet-4')).toBe(true);
    expect(matchModelPattern('claude-*', 'claude-opus-4')).toBe(true);
    expect(matchModelPattern('claude-*', 'gpt-4o (ASTRA)')).toBe(false);
    expect(matchModelPattern('gpt-4o*', 'gpt-4o (ASTRA)')).toBe(true);
  });

  it('getRoleModels resolves explicit picks, wildcards, and all-models mode', () => {
    const db = createSeedDatabase(1_760_000_000_000);
    const cloudPro = db.roles.find((r) => r.id === 'role-cloud');
    expect(cloudPro).toBeDefined();
    const models = getRoleModels(db, cloudPro!);
    expect(models).toContain('gpt-4o (ASTRA)');
    expect(models).toContain('claude-sonnet-4');
    expect(models).toContain('claude-opus-4');
    expect(models).toContain('claude-haiku-3.5');

    const localCompute = db.roles.find((r) => r.id === 'role-local');
    expect(localCompute).toBeDefined();
    const localModels = getRoleModels(db, localCompute!);
    expect(localModels).toContain('qwen2.5-32b');
    expect(localModels).toContain('qwen2.5-7b');
  });

  it('deriveRoleType distinguishes local, internet, and mixed hybrid roles', () => {
    const db = createSeedDatabase(1_760_000_000_000);
    expect(deriveRoleType(db, ['qwen', 'lab'])).toBe('local');
    expect(deriveRoleType(db, ['openai', 'anthropic'])).toBe('internet');
    expect(deriveRoleType(db, ['openai', 'qwen'])).toBe('mixed');
  });

  it('getKeyModels supports both single-rule intersection and multi-rule API keys (v1.3)', () => {
    const db = createSeedDatabase(1_760_000_000_000);
    const nimaKey = db.keys.find((k) => k.id === 'nima-cloud');
    expect(nimaKey).toBeDefined();
    expect(getKeyModels(db, nimaKey!).sort()).toEqual(['claude-sonnet-4', 'gpt-4.1-mini']);

    // Multi-rule key (Sara's Cursor · Multi-Rule spans role-hybrid and role-cloud-2)
    const multiKey = db.keys.find((k) => k.id === 'sara-hybrid');
    expect(multiKey).toBeDefined();
    expect(getKeyRuleIds(multiKey!).sort()).toEqual(['role-cloud-2', 'role-hybrid']);
    const multiModels = getKeyModels(db, multiKey!);
    expect(multiModels).toContain('gpt-4o (ASTRA)');
    expect(multiModels).toContain('qwen2.5-32b');
    expect(multiModels).toContain('gemini-2.5-pro');

    // Removing a model from a rule revokes it from the key immediately
    const role = db.roles.find((r) => r.id === 'role-cloud');
    expect(role).toBeDefined();
    role!.models = role!.models.filter((m) => m !== 'gpt-4.1-mini');
    expect(getKeyModels(db, nimaKey!)).toEqual(['claude-sonnet-4']);
  });

  it('matchUsersForRoleAssignment supports groups, specific users, User Role, and online state', () => {
    const db = createSeedDatabase(1_760_000_000_000);
    const engUsers = matchUsersForRoleAssignment(db.users, { groupIds: ['grp-eng'] });
    expect(engUsers.some((u) => u.id === 'sara')).toBe(true);
    expect(engUsers.some((u) => u.id === 'parham')).toBe(true);

    const onlineManagers = matchUsersForRoleAssignment(db.users, {
      rules: [
        { field: 'role', value: 'manager' },
        { field: 'online', value: 'true' },
      ],
    });
    expect(onlineManagers.every((u) => u.role === 'manager' && u.online && u.active)).toBe(true);
    expect(onlineManagers.some((u) => u.id === 'parham')).toBe(true);
    expect(onlineManagers.some((u) => u.id === 'sara')).toBe(false);
  });

  it('Journey 4 diagnostic telemetry shows Nima at daily cap on Cloud Pro', () => {
    const now = 1_760_000_000_000;
    const db = createSeedDatabase(now);
    const spent = getMemberCloudSpend(db, 'nima', 'role-cloud', DAY, now);
    const role = db.roles.find((r) => r.id === 'role-cloud');
    expect(role).toBeDefined();
    expect(role!.daily).not.toBeNull();
    expect(spent).toBeGreaterThanOrEqual(role!.daily!);

    const stats = getRoleStats(db, role!, now);
    expect(stats.onlineUsersCount).toBeGreaterThanOrEqual(2);
    expect(stats.assignedGroupsCount).toBeGreaterThanOrEqual(2);
    expect(stats.warnings.some((w) => w.tone === 'red')).toBe(true);
  });

  it('minute-level period bounds and bucketing populate 1m/5m/15m live usage charts', () => {
    const now = 1_760_000_000_000;
    const db = createSeedDatabase(now);
    const [start, end] = getPeriodBounds('5m', undefined, now);
    expect(end - start).toBe(5 * MINUTE);
    const filtered = db.usage.filter((r) => r.time >= start && r.time <= end);
    expect(filtered.length).toBeGreaterThan(0);
    const buckets = buildTimeSeriesBuckets(filtered, start, end, 'minute');
    expect(buckets.length).toBeGreaterThanOrEqual(5);
    expect(computeTotals(filtered).count).toBe(filtered.length);
  });

  it('estimateTokensForUsd returns sensible token estimate for cloud role', () => {
    const db = createSeedDatabase(1_760_000_000_000);
    const role = db.roles.find((r) => r.id === 'role-cloud');
    expect(role).toBeDefined();
    const tokens = estimateTokensForUsd(db, role!, 5);
    expect(tokens).not.toBeNull();
    expect(tokens!).toBeGreaterThan(100_000);
  });

  it('per-user audit export filters events accurately and neutralizes CSV formula injection', () => {
    const db = createSeedDatabase(1_760_000_000_000);
    const sara = db.users.find((u) => u.id === 'sara');
    expect(sara).toBeDefined();
    const events = getUserAuditEvents(db, sara!);
    expect(events.length).toBeGreaterThanOrEqual(2);
    const csv = buildAuditCsv(events, 'en');
    expect(csv).toContain('sara@onprem.example');
    expect(sanitizeCsvCell('=CMD()')).toBe(`"'=CMD()"`);
    expect(isValidHttpUrl('https://api.openai.example/v1')).toBe(true);
    expect(isValidHttpUrl('javascript:alert(1)')).toBe(false);
  });

  it('local capacity estimation scales throughput and pool cleanly across engines and concurrency', () => {
    const ollama = estimateLocalCapacity('Ollama', 2, 4);
    const vllm = estimateLocalCapacity('vLLM', 2, 12);
    expect(ollama.tokensPerSec).toBeGreaterThan(0);
    expect(vllm.tokensPerSec).toBeGreaterThan(ollama.tokensPerSec);
    expect(vllm.hourlyTokenPool).toBeGreaterThan(ollama.hourlyTokenPool);
    expect(vllm.maxConcurrentStreams).toBe(12);
  });

  it('computeLocalCapacityLoad flags comfortable, busy, and oversubscribed peak server load', () => {
    const now = 1_760_000_000_000;
    const db = createSeedDatabase(now);
    const ok = computeLocalCapacityLoad(db, ['lab'], 30_000, 3);
    expect(ok.status).toBe('comfortable');
    expect(ok.peakPercent).toBe(50);

    const busy = computeLocalCapacityLoad(db, ['lab'], 40_000, 4);
    expect(busy.status).toBe('busy');

    const over = computeLocalCapacityLoad(db, ['lab'], 60_000, 4);
    expect(over.status).toBe('oversubscribed');
    expect(over.peakPercent).toBe(133);

    const localTokens = getMemberLocalTokens(db, 'sara', 'role-local', DAY, now);
    expect(localTokens).toBeGreaterThan(0);
  });

  it('tiered member priority supports ties (equal priority rank 1) and clean rank updates (v1.3)', () => {
    const init = reconcileMemberPriorityTiers(['parham', 'ali', 'hassan'], {
      parham: 1,
      ali: 1,
      hassan: 2,
    });
    expect(init.parham).toBe(1);
    expect(init.ali).toBe(1);
    expect(init.hassan).toBe(2);

    const groups = groupMembersByPriorityTier(init, ['parham', 'ali', 'hassan']);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toEqual({ rank: 1, userIds: ['parham', 'ali'] });
    expect(groups[1]).toEqual({ rank: 2, userIds: ['hassan'] });

    // Promote Hassan to Rank 1 as well -> all 3 share Tier 1
    const promoted = setMemberPriorityTier(init, 'hassan', 1);
    expect(promoted.hassan).toBe(1);
    expect(promoted.parham).toBe(1);

    // Legacy flat order helper still works
    const reconciled = reconcileLocalPriorityOrder(['nima', 'sara', 'roya'], ['roya', 'sara']);
    expect(movePriorityItem(reconciled, 'nima', 'top')).toEqual(['nima', 'roya', 'sara']);
  });

  it('rule-to-rule priority ordering works for admins and per-user My Rules (v1.3)', () => {
    const db = createSeedDatabase(1_760_000_000_000);
    const sorted = sortRolesByPriority(db.roles);
    expect(sorted[0]?.id).toBe('role-cloud');
    expect(sorted[1]?.id).toBe('role-cloud-2');

    const moved = moveRolePriority(db.roles, 'role-cloud-2', 'up');
    const after = sortRolesByPriority(moved);
    expect(after[0]?.id).toBe('role-cloud-2');
    expect(after[1]?.id).toBe('role-cloud');

    const userSorted = sortUserRolesByPriority(db.roles, ['role-local', 'role-cloud-2']);
    expect(userSorted[0]?.id).toBe('role-local');
    expect(userSorted[1]?.id).toBe('role-cloud-2');
  });

  it('unlimited multi-condition schedule evaluates accurately (v1.3)', () => {
    const schedule = {
      unlimited: true,
      startDate: '2026-01-01',
      endDate: '2026-01-01',
      repeatEnabled: true,
      daysOfWeek: [],
      timeSlots: [],
      conditions: [
        {
          id: 'c1',
          daysOfWeek: [6, 1],
          allDay: false,
          timeSlots: [
            { start: '12:30', end: '16:30' },
            { start: '17:40', end: '19:30' },
          ],
        },
        {
          id: 'c2',
          daysOfWeek: [5],
          allDay: true,
          timeSlots: [],
        },
        {
          id: 'c3',
          daysOfWeek: [6],
          allDay: false,
          timeSlots: [{ start: '08:00', end: '09:00' }],
        },
      ],
    };

    expect(validateRoleSchedule(schedule).valid).toBe(true);
    expect(
      evaluateRoleSchedule(schedule, new Date(2026, 10, 14, 8, 30).getTime()).isCurrentlyActive
    ).toBe(true);

    const satGap = evaluateRoleSchedule(schedule, new Date(2026, 10, 14, 10, 0).getTime());
    expect(satGap.isCurrentlyActive).toBe(false);
    expect(satGap.nextWindow?.start).toBe('12:30');

    expect(
      evaluateRoleSchedule(schedule, new Date(2026, 10, 14, 18, 15).getTime()).isCurrentlyActive
    ).toBe(true);
    expect(
      evaluateRoleSchedule(schedule, new Date(2026, 10, 16, 8, 30).getTime()).isCurrentlyActive
    ).toBe(false);
    expect(
      evaluateRoleSchedule(schedule, new Date(2026, 10, 16, 13, 0).getTime()).isCurrentlyActive
    ).toBe(true);
    expect(
      evaluateRoleSchedule(schedule, new Date(2026, 10, 20, 3, 15).getTime()).isCurrentlyActive
    ).toBe(true);
    expect(
      evaluateRoleSchedule(schedule, new Date(2035, 5, 1, 14, 0).getTime()).state
    ).not.toBe('ended');

    const summary = formatRoleScheduleSummary(schedule, 'en', true);
    expect(summary).toContain('Unlimited');
    expect(summary).toContain('Fri (All day)');
    expect(summary).toContain('08:00–09:00');

    expect(
      validateTimeSlots([
        { start: '12:00', end: '17:00' },
        { start: '16:30', end: '20:00' },
      ]).reason
    ).toBe('overlap');
  });

  it('getUniqueAvailableModelsCatalog deduplicates models across multiple cloud accounts (v1.3)', () => {
    const db = createSeedDatabase(1_760_000_000_000);
    const catalog = getUniqueAvailableModelsCatalog(db);

    const geminiProMatches = catalog.cloud.filter((m) => m.modelId === 'gemini-2.5-pro');
    expect(geminiProMatches).toHaveLength(1);
    const geminiPro = geminiProMatches[0];
    expect(geminiPro?.accountCount).toBe(2);
    expect(geminiPro?.authMethods).toContain('oauth');
    expect(geminiPro?.authMethods).toContain('api_key');

    const gpt4oMatches = catalog.cloud.filter((m) => m.modelId === 'gpt-4o (ASTRA)');
    expect(gpt4oMatches).toHaveLength(1);
    expect(gpt4oMatches[0]?.accountCount).toBe(2);

    expect(catalog.counts.localAvailable).toBe(5);
    expect(catalog.counts.unavailable).toBe(1);
  });

  it('per-model budget rollup, user My Models rows, and Admin Dashboard insights compute cleanly (v1.3)', () => {
    const now = 1_760_000_000_000;
    const db = createSeedDatabase(now);

    const budget = computeRuleBudgetSummary(
      {
        'gemini-2.5-pro': { dailyUsd: 4, monthlyUsd: 40 },
        'gemini-2.5-flash': { dailyUsd: 1.5, monthlyUsd: 15 },
      },
      ['gemini-2.5-pro', 'gemini-2.5-flash']
    );
    expect(budget.totalDailyUsd).toBe(5.5);
    expect(budget.totalMonthlyUsd).toBe(55);
    expect(budget.configuredModelsCount).toBe(2);

    const saraModels = getUserModelAccessRows(db, 'sara', now);
    expect(saraModels.length).toBeGreaterThanOrEqual(6);
    expect(saraModels.some((r) => r.roleId === 'role-cloud' && r.roleBudgetUnit === 'usd')).toBe(true);
    expect(saraModels.some((r) => r.roleId === 'role-local' && r.roleBudgetUnit === 'tokens')).toBe(true);

    const saraTotalBudget = getUserTotalAllocatedBudget(db, 'sara', now);
    expect(saraTotalBudget.totalDailyUsd).toBeGreaterThanOrEqual(20);
    expect(saraTotalBudget.totalDailyLocalTokens).toBeGreaterThan(0);

    const insights = getDashboardInsights(db, now);
    expect(insights.onlineUsers.length).toBeGreaterThanOrEqual(5);
    expect(insights.topConsumerLastHour).not.toBeNull();
    expect(insights.topConsumerLastHour!.tokens).toBeGreaterThan(0);
    expect(insights.topConsumersLastHour).toHaveLength(6);
    expect(insights.topConsumersLastHour.every((c) => c.tokens > 0 && c.requests > 0)).toBe(true);
    expect(insights.tokensLastHour).toBeGreaterThan(0);
    expect(insights.costToday).toBeGreaterThan(0);
    expect(insights.topModels24h.length).toBeGreaterThan(0);
  });

  it('buildInitialRuleModelSelection normalizes both multi-rule and legacy single-rule API keys', () => {
    const now = 1_760_000_000_000;
    const db = createSeedDatabase(now);

    const multiKey = db.keys.find((k) => k.id === 'sara-hybrid');
    expect(multiKey).toBeDefined();
    const multiSelection = buildInitialRuleModelSelection(db, multiKey!);
    expect(Object.keys(multiSelection).sort()).toEqual(['role-cloud-2', 'role-hybrid']);
    expect(multiSelection['role-cloud-2']).toContain('gemini-2.5-pro');

    const localKey = db.keys.find((k) => k.id === 'sara-local');
    expect(localKey).toBeDefined();
    const localSelection = buildInitialRuleModelSelection(db, localKey!);
    expect(Object.keys(localSelection)).toEqual(['role-local']);
    expect(localSelection['role-local']).toContain('qwen2.5-32b');

    const nimaKey = db.keys.find((k) => k.id === 'nima-cloud');
    expect(nimaKey).toBeDefined();
    const nimaSelection = buildInitialRuleModelSelection(db, nimaKey!);
    expect(nimaSelection['role-cloud']?.slice().sort()).toEqual([
      'claude-sonnet-4',
      'gpt-4.1-mini',
    ]);
  });

  it('buildUsersClipboardTsv exports separate Status and Last Activity columns without model counts', () => {
    const now = 1_760_000_000_000;
    const db = createSeedDatabase(now);
    const sara = db.users.find((u) => u.id === 'sara');
    expect(sara).toBeDefined();

    const tsv = buildUsersClipboardTsv(db, [sara!], {
      lang: 'en',
      latinDigits: true,
      extraCols: ['handle'],
      now,
    });
    const lines = tsv.split('\n');
    expect(lines).toHaveLength(2);

    const headers = lines[0]?.split('\t') ?? [];
    expect(headers).toEqual([
      'Name',
      'Email',
      'Status',
      'Last Activity',
      'Group',
      'User Role',
      'AI Rules',
      'Username',
      'Access',
    ]);

    const row = lines[1]?.split('\t') ?? [];
    expect(row[0]).toBe('Sara Ahmadi');
    expect(row[1]).toBe('sara@onprem.example');
    expect(row[2]).toBe('Online');
    expect((row[3] ?? '').length).toBeGreaterThan(0);
    expect(row[5]).toBe('Member');
    expect(row[6] ?? '').not.toContain('models');
    expect(row[7]).toBe('@sara');
    expect(row[8]).toBe('Active');
  });

  it('paginateItems activates strictly above 20 entries and clamps page bounds safely', () => {
    const twenty = Array.from({ length: 20 }, (_, i) => i + 1);
    const res20 = paginateItems(twenty, 1);
    expect(res20.hasPagination).toBe(false);
    expect(res20.totalPages).toBe(1);
    expect(res20.items).toHaveLength(20);
    expect(res20.startIndex).toBe(1);
    expect(res20.endIndex).toBe(20);

    const fortyThree = Array.from({ length: 43 }, (_, i) => i + 1);
    const page1 = paginateItems(fortyThree, 1);
    expect(page1.hasPagination).toBe(true);
    expect(page1.totalPages).toBe(3);
    expect(page1.items[0]).toBe(1);
    expect(page1.items[19]).toBe(20);
    expect(page1.startIndex).toBe(1);
    expect(page1.endIndex).toBe(20);

    const page3 = paginateItems(fortyThree, 99);
    expect(page3.page).toBe(3);
    expect(page3.items).toEqual([41, 42, 43]);
    expect(page3.startIndex).toBe(41);
    expect(page3.endIndex).toBe(43);

    const empty = paginateItems([], 2);
    expect(empty.hasPagination).toBe(false);
    expect(empty.page).toBe(1);
    expect(empty.startIndex).toBe(0);
    expect(empty.endIndex).toBe(0);
  });

  it('refreshStaleTelemetry slides aged localStorage telemetry forward and tops up missing past-hour consumers', () => {
    const sixHoursAgo = 1_760_000_000_000;
    const now = sixHoursAgo + 6 * 3_600_000;

    const staleDb = createSeedDatabase(sixHoursAgo);
    staleDb.keys = staleDb.keys.filter((k) => k.id !== 'roya-cloud' && k.id !== 'parham-cloud');
    staleDb.usage = staleDb.usage.map((r) =>
      r.user === 'navid' && r.time >= sixHoursAgo - 3_600_000
        ? { ...r, user: 'sara', key: 'sara-cloud' }
        : r
    );
    staleDb.usage = staleDb.usage.filter((r) => r.key !== 'roya-cloud' && r.key !== 'parham-cloud');
    const firstRole = staleDb.roles[0];
    expect(firstRole).toBeDefined();
    firstRole!.notes = 'Custom admin edit preserved';

    expect(getDashboardInsights(staleDb, now).topConsumersLastHour).toHaveLength(0);

    const refreshed = refreshStaleTelemetry(staleDb, createSeedDatabase(now), now);
    const insights = getDashboardInsights(refreshed, now);

    expect(insights.topConsumersLastHour).toHaveLength(6);
    expect(insights.topConsumersLastHour.every((c) => c.tokens > 0 && c.requests > 0)).toBe(true);
    expect(insights.topConsumersLastHour.some((c) => c.user.id === 'navid')).toBe(true);
    expect(
      refreshed.usage.some((r) => r.key === 'roya-cloud' && r.time >= now - 3_600_000)
    ).toBe(true);
    expect(refreshed.roles[0]?.notes).toBe('Custom admin edit preserved');
  });

  it('computeNiceChartMax picks tight 4-step ceilings so curves fill chart height', () => {
    expect(computeNiceChartMax(4_250_000, 'tokens')).toBe(4_800_000);
    expect(computeNiceChartMax(2_100_000, 'tokens')).toBe(2_400_000);
    expect(computeNiceChartMax(11.26, 'cost')).toBe(12);
    expect(computeNiceChartMax(0.18, 'cost')).toBe(0.2);
    expect(computeNiceChartMax(3, 'requests')).toBe(4);
    expect(computeNiceChartMax(0, 'tokens')).toBe(4);
    expect(computeNiceChartMax(0, 'cost')).toBe(1);
  });
});
