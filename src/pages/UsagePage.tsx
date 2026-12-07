'use client';

import React, { useMemo, useState } from 'react';
import { EmptyState, PageHeader, SegmentedControl } from '@ds/index.ts';
import { AlignLeft, ArrowDown, ArrowUpDown, BarChart3, Download, PieChart, Trash2, TrendingUp, } from 'lucide-react';
import { useNow } from '@shared/index.ts';
import { useWorkspace } from '@features/workspace';
import {
  buildTimeSeriesBuckets, buildUsageCsv, computeDistribution, computeTotals, defaultGranularityForPeriod, getActiveRolesForUser, getPeriodBounds, rankUsers, } from '@features/workspace';
import {
  formatCompact, formatDate, formatNum, formatUsd, PERIOD_OPTIONS, } from '@features/workspace';
import type {
  ChartGranularity, ChartMetric, DistributionDimension, PeriodPreset, UsageRecord, } from '@features/workspace';
import {
  ConfirmModal, Drawer } from '@features/workspace';
import { DistributionChart, TimeSeriesChart } from '@features/workspace';
import { TablePagination, usePagination } from '@features/workspace';
import {
  ActiveUsageFiltersBar,
  UsageFilterControls,
  type UsageFilterState,
} from '@features/workspace';

export const UsagePage: React.FC<{ initialKeyId?: string }> = ({ initialKeyId }) => {
  const {
    db,
    updateDb,
    currentUser,
    isAdmin,
    isManagerOrAdmin,
    navigate,
    addAudit,
    showToast,
    downloadFile,
    lang,
    latinDigits,
    tr,
    loc,
  } = useWorkspace();

  // Timeframe & chart controls
  const [period, setPeriod] = useState<PeriodPreset>('7d');
  const [customSince, setCustomSince] = useState('');
  const [customUntil, setCustomUntil] = useState('');
  const [granularityOverride, setGranularityOverride] = useState<ChartGranularity | null>(null);
  const [metric, setMetric] = useState<ChartMetric>('tokens');
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [distDim, setDistDim] = useState<DistributionDimension>('model');
  const [distMode, setDistMode] = useState<'donut' | 'bars'>('donut');

  // Two-tier filters (Tier 1 primary + Tier 2 expandable granular sub2api filters)
  const [userFilter, setUserFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [modelFilter, setModelFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [keyFilter, setKeyFilter] = useState(initialKeyId || 'all');
  const [trackedInitialKeyId, setTrackedInitialKeyId] = useState(initialKeyId);
  if (initialKeyId !== trackedInitialKeyId) {
    setTrackedInitialKeyId(initialKeyId);
    if (initialKeyId) {
      setKeyFilter(initialKeyId);
    }
  }

  const [reqTypeFilter, setReqTypeFilter] = useState<'all' | 'stream' | 'sync'>('all');
  const [reqKindFilter, setReqKindFilter] = useState<'all' | 'inference' | 'compaction'>('all');
  const [billingModeFilter, setBillingModeFilter] = useState<'all' | 'cloud' | 'local'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | '200' | '429' | '503'>('all');
  const [ipQuery, setIpQuery] = useState('');
  const [minLatency, setMinLatency] = useState('');

  // Tabs & Drawers
  const [tab, setTab] = useState<'requests' | 'errors' | 'ranking'>('requests');
  const [rankSort, setRankSort] = useState<'tokens' | 'requests' | 'cost'>('tokens');
  const [rankLimit, setRankLimit] = useState(20);
  const [inspectRow, setInspectRow] = useState<UsageRecord | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const now = useNow();
  const [start, end] = useMemo(
    () =>
      getPeriodBounds(
        period,
        period === 'custom' && customSince && customUntil
          ? { since: customSince, until: customUntil }
          : undefined,
        now
      ),
    [period, customSince, customUntil, now]
  );

  const granularity = granularityOverride || defaultGranularityForPeriod(period);

  const allModels = useMemo(() => {
    const scoped = isManagerOrAdmin
      ? db.usage
      : db.usage.filter((r) => r.user === currentUser?.id);
    return [...new Set(scoped.map((r) => r.model))].sort();
  }, [db.usage, isManagerOrAdmin, currentUser?.id]);

  const filterableKeys = useMemo(() => {
    if (!isManagerOrAdmin) {
      return db.keys.filter((k) => k.user === currentUser?.id);
    }
    if (userFilter !== 'all') {
      return db.keys.filter((k) => k.user === userFilter);
    }
    return db.keys;
  }, [db.keys, isManagerOrAdmin, currentUser?.id, userFilter]);

  const filterableRoles = useMemo(() => {
    if (isManagerOrAdmin) return db.roles;
    if (!currentUser) return [];
    const active = getActiveRolesForUser(db, currentUser.id, now);
    const activeIds = new Set(active.map((r) => r.id));
    const usedIds = new Set(
      db.usage.filter((r) => r.user === currentUser.id).map((r) => r.roleId)
    );
    return db.roles.filter((r) => activeIds.has(r.id) || usedIds.has(r.id));
  }, [db, isManagerOrAdmin, currentUser, now]);

  const filteredRows = useMemo(() => {
    const minLat = Number(minLatency) || 0;
    const ipQ = ipQuery.trim().toLowerCase();
    return db.usage.filter((r) => {
      if (!isManagerOrAdmin && r.user !== currentUser?.id) return false;
      if (r.time < start || r.time > end) return false;
      if (userFilter !== 'all' && r.user !== userFilter) return false;
      if (groupFilter !== 'all') {
        const u = db.users.find((x) => x.id === r.user);
        if (u?.groupId !== groupFilter) return false;
      }
      if (roleFilter !== 'all' && r.roleId !== roleFilter) return false;
      if (modelFilter !== 'all' && r.model !== modelFilter) return false;
      if (sourceFilter !== 'all' && r.source !== sourceFilter) return false;
      if (keyFilter !== 'all' && r.key !== keyFilter) return false;
      if (reqTypeFilter !== 'all' && r.type !== reqTypeFilter) return false;
      if (reqKindFilter !== 'all' && r.kind !== reqKindFilter) return false;
      if (billingModeFilter === 'cloud' && r.sourceType !== 'internet') return false;
      if (billingModeFilter === 'local' && r.sourceType !== 'local') return false;
      if (statusFilter !== 'all' && String(r.status) !== statusFilter) return false;
      if (ipQ && !r.ip.toLowerCase().includes(ipQ)) return false;
      if (minLat > 0 && r.latency < minLat) return false;
      return true;
    });
  }, [
    db.usage,
    db.users,
    isManagerOrAdmin,
    currentUser?.id,
    start,
    end,
    userFilter,
    groupFilter,
    roleFilter,
    modelFilter,
    sourceFilter,
    keyFilter,
    reqTypeFilter,
    reqKindFilter,
    billingModeFilter,
    statusFilter,
    ipQuery,
    minLatency,
  ]);

  const errorRows = useMemo(() => filteredRows.filter((r) => r.status !== 200), [filteredRows]);
  const totals = useMemo(() => computeTotals(filteredRows), [filteredRows]);
  const buckets = useMemo(
    () => buildTimeSeriesBuckets(filteredRows, start, end, granularity),
    [filteredRows, start, end, granularity]
  );
  const distItems = useMemo(
    () => computeDistribution(db, filteredRows, distDim, metric, lang),
    [db, filteredRows, distDim, metric, lang]
  );
  const ranked = useMemo(
    () =>
      rankUsers(filteredRows, rankSort === 'requests' ? 'count' : rankSort).slice(0, rankLimit),
    [filteredRows, rankSort, rankLimit]
  );

  const activeRequestRows = tab === 'errors' ? errorRows : filteredRows;
  const requestsPagination = usePagination(activeRequestRows);
  const rankingPagination = usePagination(ranked);

  const handleExport = (ext: 'csv' | 'xls') => {
    const csv = buildUsageCsv(db, filteredRows, isManagerOrAdmin, lang);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(
      `usage-${stamp}.${ext === 'xls' ? 'csv' : 'csv'}`,
      csv,
      'text/csv;charset=utf-8'
    );
    showToast(tr(`Exported ${filteredRows.length} usage records`, `${formatNum(filteredRows.length, lang, latinDigits)} رکورد مصرف ذخیره شد`));
  };

  const handleClearMatching = () => {
    const ids = new Set(filteredRows.map((r) => r.id));
    updateDb((prev) => ({
      ...prev,
      usage: prev.usage.filter((r) => !ids.has(r.id)),
    }));
    addAudit('usage.clear', [
      `Cleared ${ids.size} matching usage record(s)`,
      `پاکسازی ${ids.size} رکورد مصرف`,
    ], { method: 'DELETE' });
    showToast(tr(`Cleared ${ids.size} records`, `${formatNum(ids.size, lang, latinDigits)} رکورد پاک شد`));
    setClearConfirmOpen(false);
  };

  const filterState: UsageFilterState = {
    period,
    customSince,
    customUntil,
    userFilter,
    groupFilter,
    roleFilter,
    modelFilter,
    sourceFilter,
    keyFilter,
    reqTypeFilter,
    reqKindFilter,
    billingModeFilter,
    statusFilter,
    ipQuery,
    minLatency,
  };

  const resetAllFilters = () => {
    setUserFilter('all');
    setGroupFilter('all');
    setKeyFilter('all');
    setRoleFilter('all');
    setModelFilter('all');
    setSourceFilter('all');
    setReqTypeFilter('all');
    setReqKindFilter('all');
    setBillingModeFilter('all');
    setStatusFilter('all');
    setIpQuery('');
    setMinLatency('');
  };

  const clearSingleFilter = (id: string) => {
    if (id === 'user') {
      setUserFilter('all');
      setKeyFilter('all');
    } else if (id === 'group') setGroupFilter('all');
    else if (id === 'key') setKeyFilter('all');
    else if (id === 'role') setRoleFilter('all');
    else if (id === 'model') setModelFilter('all');
    else if (id === 'source') setSourceFilter('all');
    else if (id === 'billing') setBillingModeFilter('all');
    else if (id === 'status') setStatusFilter('all');
    else if (id === 'type') setReqTypeFilter('all');
    else if (id === 'kind') setReqKindFilter('all');
    else if (id === 'ip') setIpQuery('');
    else if (id === 'latency') setMinLatency('');
  };

  const activePeriodLabel =
    loc(PERIOD_OPTIONS.find(([id]) => id === period)?.[1]) || period;

  const breakdownDimensions: Array<{ id: DistributionDimension; label: string }> = [
    { id: 'model', label: tr('Model', 'مدل') },
    { id: 'roleId', label: tr('Rule', 'قانون') },
    ...(isManagerOrAdmin
      ? [
          { id: 'groupId' as const, label: tr('Group', 'گروه') },
          { id: 'source' as const, label: tr('Source', 'منبع') },
        ]
      : []),
    { id: 'endpoint', label: tr('Endpoint', 'مسیر') },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={isManagerOrAdmin ? tr('Current Usage', 'مصرف جاری') : tr('My Usage', 'مصرف من')}
        subtitle={tr(
          'Transparent minute-to-month analytics across models, rules, groups, and live requests.',
          'تحلیل شفاف مصرف از مقیاس دقیقه‌ای تا ماهانه بر اساس مدل، قانون، گروه و درخواست‌ها.'
        )}
        toolbar={
          <>
            <UsageFilterControls
              filters={filterState}
              isManagerOrAdmin={isManagerOrAdmin}
              allModels={allModels}
              filterableKeys={filterableKeys}
              filterableRoles={filterableRoles}
              matchingCount={filteredRows.length}
              onPeriodChange={(next) => {
                setPeriod(next);
                setGranularityOverride(null);
              }}
              onCustomRangeChange={(since, until) => {
                setCustomSince(since);
                setCustomUntil(until);
              }}
              onUserChange={(next) => {
                setUserFilter(next);
                setKeyFilter('all');
              }}
              onGroupChange={setGroupFilter}
              onKeyChange={setKeyFilter}
              onRoleChange={setRoleFilter}
              onModelChange={setModelFilter}
              onSourceChange={setSourceFilter}
              onReqTypeChange={setReqTypeFilter}
              onReqKindChange={setReqKindFilter}
              onBillingModeChange={setBillingModeFilter}
              onStatusChange={setStatusFilter}
              onIpQueryChange={setIpQuery}
              onMinLatencyChange={setMinLatency}
              onResetAll={resetAllFilters}
            />

            <div className="apple-glass-pill inline-flex h-10 items-center gap-0.5 rounded-full p-1">
              <button
                type="button"
                onClick={() => handleExport('csv')}
                aria-label={tr('Export CSV / Excel', 'خروجی CSV / اکسل')}
                title={tr('Export CSV / Excel', 'خروجی CSV / اکسل')}
                className="apple-toolbar-btn h-8 w-8"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              {isAdmin && filteredRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => setClearConfirmOpen(true)}
                  aria-label={tr('Clear Matching', 'پاکسازی موارد')}
                  title={tr('Clear Matching', 'پاکسازی موارد')}
                  className="apple-toolbar-btn h-8 w-8 text-[var(--apple-red)] hover:!bg-[var(--apple-red-tint)] hover:!text-[var(--apple-red)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </>
        }
      />

      {/* Progressive Disclosure: Removable tokens shown ONLY when filters are active */}
      <ActiveUsageFiltersBar
        filters={filterState}
        isManagerOrAdmin={isManagerOrAdmin}
        onClearField={clearSingleFilter}
        onResetAll={resetAllFilters}
      />

      {/* Multi-Chart Visualization Grid (Unified Interactive KPI Metric Strip + Breakdown) */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Primary Usage Activity Card (Matches Dashboard UX) */}
        <section className="m3-card flex flex-col overflow-hidden lg:col-span-2">
          {/* Clean Single-Row Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4">
            <div className="flex items-baseline gap-2.5 min-w-0">
              <h2 className="font-display text-[15px] font-semibold tracking-tight text-[var(--apple-text)]">
                {tr('Usage Activity', 'روند مصرف')}
              </h2>
              <span className="truncate text-xs text-[var(--apple-text-muted)]">
                {activePeriodLabel}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SegmentedControl
                size="sm"
                ariaLabel={tr('Chart granularity', 'بازه تفکیک نمودار')}
                value={granularity}
                onChange={(g) => setGranularityOverride(g)}
                options={[
                  { id: 'minute', label: tr('Min', 'دقیقه') },
                  { id: 'hour', label: tr('Hour', 'ساعت') },
                  { id: 'day', label: tr('Day', 'روز') },
                ]}
              />

              <div
                role="group"
                aria-label={tr('Chart type', 'نوع نمودار')}
                className="inline-flex items-center gap-0.5 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-fill-quaternary)] p-[3px]"
              >
                <button
                  type="button"
                  aria-pressed={chartType === 'area'}
                  aria-label={tr('Area chart', 'نمودار خطی')}
                  title={tr('Area chart', 'نمودار خطی')}
                  onClick={() => setChartType('area')}
                  className={`inline-flex h-[24px] w-[28px] items-center justify-center rounded-full transition-all duration-200 ${
                    chartType === 'area'
                      ? 'border border-[var(--apple-separator)] bg-[var(--apple-surface)] text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                      : 'text-[var(--apple-text-muted)] hover:text-[var(--apple-text)]'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-pressed={chartType === 'bar'}
                  aria-label={tr('Bar chart', 'نمودار ستونی')}
                  title={tr('Bar chart', 'نمودار ستونی')}
                  onClick={() => setChartType('bar')}
                  className={`inline-flex h-[24px] w-[28px] items-center justify-center rounded-full transition-all duration-200 ${
                    chartType === 'bar'
                      ? 'border border-[var(--apple-separator)] bg-[var(--apple-surface)] text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                      : 'text-[var(--apple-text-muted)] hover:text-[var(--apple-text)]'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 4-Column Interactive KPI Metric Tabs — Summaries double as chart series switchers */}
          <div
            role="group"
            aria-label={tr('Select chart metric', 'انتخاب شاخص نمودار')}
            className="grid grid-cols-2 border-y border-[var(--apple-separator)] sm:grid-cols-4 sm:divide-x sm:divide-[var(--apple-separator)] rtl:sm:divide-x-reverse"
          >
            {(
              [
                {
                  id: 'tokens',
                  label: tr('Total Tokens', 'مجموع توکن'),
                  value: formatCompact(totals.tokens, lang, latinDigits),
                  sub: `${tr('Cache', 'کش')}: ${formatCompact(totals.cache, lang, latinDigits)}`,
                },
                {
                  id: 'cost',
                  label: tr('Cloud Spend', 'هزینه ابری'),
                  value: formatUsd(totals.cost, lang, latinDigits),
                  sub: `${formatNum(totals.localRequests, lang, latinDigits)} ${tr('local req', 'درخواست محلی')}`,
                  ltr: true,
                },
                {
                  id: 'requests',
                  label: tr('Requests', 'درخواست‌ها'),
                  value: formatNum(totals.count, lang, latinDigits),
                  sub: `${formatNum(totals.ok, lang, latinDigits)} OK · ${formatNum(totals.errors, lang, latinDigits)} ${tr('err', 'خطا')}`,
                },
                {
                  id: 'latency',
                  label: tr('Avg Latency', 'میانگین تأخیر'),
                  value: `${formatNum(totals.latency, lang, latinDigits)} ms`,
                  sub: tr('Average response', 'میانگین زمان پاسخ'),
                  ltr: true,
                },
              ] satisfies ReadonlyArray<{
                id: ChartMetric;
                label: string;
                value: string;
                sub: string;
                ltr?: boolean;
              }>
            ).map((item, idx) => {
              const active = metric === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMetric(item.id)}
                  className={`group relative flex flex-col items-start px-5 py-4 text-start transition-colors duration-150 ${
                    idx >= 2 ? 'border-t border-[var(--apple-separator)] sm:border-t-0' : ''
                  } ${
                    idx % 2 === 1 ? 'border-s border-[var(--apple-separator)] sm:border-s-0' : ''
                  } ${
                    active
                      ? 'bg-[var(--apple-blue-tint)]/30 dark:bg-[var(--apple-blue-tint)]/20'
                      : 'hover:bg-[var(--apple-row-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--apple-text-muted)]">
                    <span
                      className={`h-2 w-2 rounded-full transition-colors ${
                        active
                          ? 'bg-[var(--apple-blue)]'
                          : 'bg-[var(--apple-separator-strong)] group-hover:bg-[var(--apple-text-muted)]'
                      }`}
                    />
                    <span className={active ? 'text-[var(--apple-text-secondary)]' : ''}>
                      {item.label}
                    </span>
                  </span>
                  <span
                    className={`font-display mt-1.5 text-[24px] font-bold leading-tight tracking-tight tabular-nums ${
                      item.ltr ? 'ltr-isolate' : ''
                    } ${
                      active
                        ? 'text-[var(--apple-text)]'
                        : 'text-[var(--apple-text-secondary)] group-hover:text-[var(--apple-text)]'
                    }`}
                  >
                    {item.value}
                  </span>
                  <span className="mt-1 truncate max-w-full text-[12.5px] tabular-nums text-[var(--apple-text-secondary)]/85">
                    {item.sub}
                  </span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--apple-blue)]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Chart Canvas */}
          <div className="flex flex-1 flex-col justify-center px-6 pt-5 pb-6">
            <TimeSeriesChart
              buckets={buckets}
              metric={metric}
              chartType={chartType}
              granularity={granularity}
              height={340}
            />
          </div>
        </section>

        {/* Companion Breakdown Card */}
        <section className="m3-card flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-4">
            <h2 className="font-display text-[15px] font-semibold tracking-tight text-[var(--apple-text)]">
              {tr('Breakdown', 'تفکیک مصرف')}
            </h2>

            <div
              role="group"
              aria-label={tr('Breakdown view', 'نمای تفکیک')}
              className="inline-flex items-center gap-0.5 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-fill-quaternary)] p-[3px]"
            >
              <button
                type="button"
                aria-pressed={distMode === 'donut'}
                aria-label={tr('Donut chart', 'نمودار دایره‌ای')}
                title={tr('Donut chart', 'نمودار دایره‌ای')}
                onClick={() => setDistMode('donut')}
                className={`inline-flex h-[24px] w-[28px] items-center justify-center rounded-full transition-all duration-200 ${
                  distMode === 'donut'
                    ? 'border border-[var(--apple-separator)] bg-[var(--apple-surface)] text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-[var(--apple-text-muted)] hover:text-[var(--apple-text)]'
                }`}
              >
                <PieChart className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-pressed={distMode === 'bars'}
                aria-label={tr('Bar breakdown', 'نمودار میله‌ای')}
                title={tr('Bar breakdown', 'نمودار میله‌ای')}
                onClick={() => setDistMode('bars')}
                className={`inline-flex h-[24px] w-[28px] items-center justify-center rounded-full transition-all duration-200 ${
                  distMode === 'bars'
                    ? 'border border-[var(--apple-separator)] bg-[var(--apple-surface)] text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-[var(--apple-text-muted)] hover:text-[var(--apple-text)]'
                }`}
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Clean Hairline Dimension Selector Strip */}
          <div
            role="group"
            aria-label={tr('Breakdown dimension', 'بعد تفکیک')}
            className="no-scrollbar flex items-center gap-1 overflow-x-auto border-y border-[var(--apple-separator)] bg-[var(--apple-surface-secondary)]/35 px-3 py-2"
          >
            {breakdownDimensions.map((dim) => {
              const active = distDim === dim.id;
              return (
                <button
                  key={dim.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDistDim(dim.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] transition-all duration-150 ${
                    active
                      ? 'border border-[var(--apple-separator)] bg-[var(--apple-surface)] font-semibold text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                      : 'border border-transparent font-medium text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)]'
                  }`}
                >
                  {dim.label}
                </button>
              );
            })}
          </div>

          <div
            className={`flex flex-1 flex-col px-5 pt-5 pb-6 ${
              distMode === 'bars' ? 'justify-start' : 'justify-center'
            }`}
          >
            <DistributionChart items={distItems} metric={metric} mode={distMode} />
          </div>
        </section>
      </div>

      {/* Unified Data Table Card: Single Integrated Tab Bar + Direct Column Sorting */}
      <section className="apple-minimal-table">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--apple-separator)] px-5">
          {/* Flush Bottom-Underline Tab Bar */}
          <div
            role="tablist"
            aria-label={tr('Usage views', 'نماهای مصرف')}
            className="flex items-center gap-6 overflow-x-auto"
          >
            {(
              [
                {
                  id: 'requests',
                  label: tr('Requests', 'درخواست‌ها'),
                  count: filteredRows.length,
                },
                {
                  id: 'errors',
                  label: tr('Errors', 'خطاها'),
                  count: errorRows.length,
                  tone: errorRows.length > 0 ? 'error' : undefined,
                },
                ...(isManagerOrAdmin
                  ? [
                      {
                        id: 'ranking' as const,
                        label: tr('User Ranking', 'رتبه‌بندی کاربران'),
                        count: ranked.length,
                      },
                    ]
                  : []),
              ] satisfies ReadonlyArray<{
                id: 'requests' | 'errors' | 'ranking';
                label: string;
                count: number;
                tone?: 'error';
              }>
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap py-3.5 text-[13.5px] transition-colors duration-150 ${
                    active
                      ? 'font-semibold text-[var(--apple-text)]'
                      : 'font-medium text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`font-mono text-[12px] font-normal tabular-nums ${
                      item.tone === 'error'
                        ? active
                          ? 'text-[var(--apple-red)]'
                          : 'text-[var(--apple-red)]/80'
                        : active
                        ? 'text-[var(--apple-text-secondary)]'
                        : 'text-[var(--apple-text-muted)]'
                    }`}
                  >
                    {formatNum(item.count, lang, latinDigits)}
                  </span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--apple-blue)]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right-Aligned Contextual Action Slot (Single Row, Zero Stacked Toolbars) */}
          <div className="flex shrink-0 items-center gap-2.5 py-2">
            {tab === 'ranking' && isManagerOrAdmin ? (
              <label className="inline-flex items-center gap-2 text-[12px] text-[var(--apple-text-muted)]">
                <span className="hidden sm:inline">{tr('Show', 'نمایش')}</span>
                <select
                  aria-label={tr('Ranking limit', 'تعداد نمایش رتبه‌بندی')}
                  value={rankLimit}
                  onChange={(e) => setRankLimit(Number(e.target.value))}
                  className="h-8 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-fill-quaternary)] ps-3 text-[12px] font-medium text-[var(--apple-text)] hover:border-[var(--apple-separator-strong)]"
                >
                  {[20, 50, 100, 200].map((n) => (
                    <option key={n} value={n}>
                      {tr(`Top ${n}`, `${formatNum(n, lang, latinDigits)} نفر اول`)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <span className="hidden text-[12px] text-[var(--apple-text-muted)] sm:inline">
                {tr('Select a row to inspect request details', 'برای مشاهده جزئیات روی یک ردیف کلیک کنید')}
              </span>
            )}
          </div>
        </div>

        {/* Requests / Errors Table */}
        {(tab === 'requests' || tab === 'errors') && (
          <>
            {(tab === 'errors' ? errorRows : filteredRows).length === 0 ? (
              <EmptyState title={tr('No matching requests', 'درخواستی با این فیلترها یافت نشد')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr>
                      <th className="px-5 text-start">{tr('Time', 'زمان')}</th>
                      {isManagerOrAdmin && <th className="px-3 text-start">{tr('User', 'کاربر')}</th>}
                      <th className="px-3 text-start">{tr('API Key', 'کلید API')}</th>
                      <th className="px-3 text-start">{tr('Model', 'مدل')}</th>
                      <th className="px-3 text-start">{tr('Rule', 'قانون')}</th>
                      <th className="px-3 text-end">{tr('In / Out', 'ورودی / خروجی')}</th>
                      <th className="px-3 text-end">{tr('Cost', 'هزینه')}</th>
                      <th className="px-3 text-end">{tr('Latency', 'تأخیر')}</th>
                      <th className="px-5 text-end">{tr('Status', 'وضعیت')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--apple-separator)]">
                    {requestsPagination.items.map((row) => {
                      const u = db.users.find((x) => x.id === row.user);
                      const k = db.keys.find((x) => x.id === row.key);
                      const r = db.roles.find((x) => x.id === row.roleId);
                      return (
                        <tr
                          key={row.id}
                          onClick={() => setInspectRow(row)}
                          className="cursor-pointer hover:bg-[var(--m3-surface-low)]"
                        >
                          <td className="px-5 py-2.5 whitespace-nowrap text-[var(--m3-text-secondary)]">
                            {formatDate(row.time, lang, latinDigits, db.settings.timezone, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          {isManagerOrAdmin && (
                            <td className="px-3 py-2.5 whitespace-nowrap font-medium">{loc(u?.name)}</td>
                          )}
                          <td className="px-3 py-2.5 whitespace-nowrap text-[var(--m3-text-secondary)]">
                            {k ? (
                              <span className="font-medium text-[var(--m3-text)]">{k.name}</span>
                            ) : (
                              <span className="font-mono text-[11px] text-[var(--m3-text-muted)]">
                                {row.key}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11.5px] ltr-isolate whitespace-nowrap">
                            {row.model}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap text-[var(--m3-text-secondary)]">
                            {loc(r?.name)}
                          </td>
                          <td className="px-3 py-2.5 text-end font-mono tabular-nums whitespace-nowrap">
                            {formatCompact(row.input, lang, latinDigits)} /{' '}
                            {formatCompact(row.output, lang, latinDigits)}
                          </td>
                          <td className="px-3 py-2.5 text-end font-mono tabular-nums ltr-isolate">
                            {row.sourceType === 'local'
                              ? tr('Local', 'محلی')
                              : formatUsd(row.cost, lang, latinDigits, 3)}
                          </td>
                          <td className="px-3 py-2.5 text-end font-mono tabular-nums ltr-isolate">
                            {formatNum(row.latency, lang, latinDigits)} ms
                          </td>
                          <td className="px-5 py-2.5 text-end font-mono">
                            <span
                              className={
                                row.status === 200
                                  ? 'text-[var(--m3-success)]'
                                  : row.status === 429
                                  ? 'text-[var(--m3-warning)]'
                                  : 'text-[var(--m3-error)]'
                              }
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <TablePagination
              page={requestsPagination.page}
              totalPages={requestsPagination.totalPages}
              totalItems={requestsPagination.totalItems}
              startIndex={requestsPagination.startIndex}
              endIndex={requestsPagination.endIndex}
              pageSize={requestsPagination.pageSize}
              onPageChange={requestsPagination.setPage}
            />
          </>
        )}

        {/* User Ranking Table with Direct Sortable Column Headers */}
        {tab === 'ranking' && isManagerOrAdmin && (
          <>
            {ranked.length === 0 ? (
              <EmptyState title={tr('No user activity in this period', 'فعالیتی برای کاربران در این بازه ثبت نشده است')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr>
                      <th className="w-14 px-5 text-start">#</th>
                      <th className="px-3 text-start">{tr('User', 'کاربر')}</th>
                      <th className="px-3 text-start">{tr('Group', 'گروه')}</th>
                      {(
                        [
                          {
                            id: 'requests',
                            label: tr('Requests', 'درخواست'),
                            padClass: 'px-3',
                          },
                          {
                            id: 'tokens',
                            label: tr('Tokens', 'توکن'),
                            padClass: 'px-3',
                          },
                          {
                            id: 'cost',
                            label: tr('Cloud Spend', 'هزینه ابری'),
                            padClass: 'px-5',
                          },
                        ] satisfies ReadonlyArray<{
                          id: 'requests' | 'tokens' | 'cost';
                          label: string;
                          padClass: string;
                        }>
                      ).map((col) => {
                        const active = rankSort === col.id;
                        return (
                          <th
                            key={col.id}
                            aria-sort={active ? 'descending' : 'none'}
                            className={`${col.padClass} text-end`}
                          >
                            <button
                              type="button"
                              onClick={() => setRankSort(col.id)}
                              aria-label={tr(`Sort by ${col.label}`, `مرتب‌سازی بر اساس ${col.label}`)}
                              className={`group inline-flex items-center justify-end gap-1.5 whitespace-nowrap rounded-md py-0.5 transition-colors duration-150 ${
                                active
                                  ? 'font-semibold text-[var(--apple-text)]'
                                  : 'font-medium text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)]'
                              }`}
                            >
                              {active ? (
                                <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[var(--apple-blue)]" />
                              ) : (
                                <ArrowUpDown className="h-3 w-3 shrink-0 opacity-45 transition-opacity group-hover:opacity-100" />
                              )}
                              <span>{col.label}</span>
                            </button>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--apple-separator)]">
                    {rankingPagination.items.map(({ userId, aggregate }, idx) => {
                      const u = db.users.find((x) => x.id === userId);
                      const g = db.groups.find((x) => x.id === u?.groupId);
                      if (!u) return null;
                      const globalRank =
                        (rankingPagination.page - 1) * rankingPagination.pageSize + idx + 1;
                      const initials = loc(u.name)
                        .split(/\s+/)
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase();
                      return (
                        <tr
                          key={userId}
                          onClick={() => navigate('user-detail', u.id)}
                          className="cursor-pointer hover:bg-[var(--m3-surface-low)]"
                        >
                          <td className="px-5 py-3 font-mono tabular-nums text-[var(--apple-text-muted)]">
                            {formatNum(globalRank, lang, latinDigits)}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                aria-hidden="true"
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--apple-fill-tertiary)] font-mono text-[11px] font-semibold text-[var(--apple-text-secondary)]"
                              >
                                {initials}
                              </span>
                              <span className="font-semibold text-[var(--apple-text)]">
                                {loc(u.name)}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-[var(--apple-text-secondary)]">
                            {loc(g?.name)}
                          </td>
                          <td
                            className={`px-3 py-3 text-end font-mono tabular-nums ${
                              rankSort === 'requests'
                                ? 'font-semibold text-[var(--apple-text)]'
                                : 'text-[var(--apple-text-secondary)]'
                            }`}
                          >
                            {formatNum(aggregate.count, lang, latinDigits)}
                          </td>
                          <td
                            className={`px-3 py-3 text-end font-mono tabular-nums ${
                              rankSort === 'tokens'
                                ? 'font-semibold text-[var(--apple-text)]'
                                : 'text-[var(--apple-text-secondary)]'
                            }`}
                          >
                            {formatCompact(aggregate.tokens, lang, latinDigits)}
                          </td>
                          <td
                            className={`px-5 py-3 text-end font-mono tabular-nums ltr-isolate ${
                              rankSort === 'cost'
                                ? 'font-semibold text-[var(--apple-text)]'
                                : 'text-[var(--apple-text-secondary)]'
                            }`}
                          >
                            {formatUsd(aggregate.cost, lang, latinDigits)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <TablePagination
              page={rankingPagination.page}
              totalPages={rankingPagination.totalPages}
              totalItems={rankingPagination.totalItems}
              startIndex={rankingPagination.startIndex}
              endIndex={rankingPagination.endIndex}
              pageSize={rankingPagination.pageSize}
              onPageChange={rankingPagination.setPage}
            />
          </>
        )}
      </section>

      {/* Request Details Drawer */}
      <Drawer
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={tr('Request Details', 'جزئیات درخواست')}
        subtitle={inspectRow?.id}
      >
        {inspectRow && (
          <div className="space-y-3 text-xs">
            {[
              [tr('Timestamp', 'زمان'), formatDate(inspectRow.time, lang, latinDigits, db.settings.timezone, { dateStyle: 'medium', timeStyle: 'medium' })],
              [tr('API Key', 'کلید API'), db.keys.find((x) => x.id === inspectRow.key)?.name || inspectRow.key],
              [tr('Model', 'مدل'), inspectRow.model],
              [tr('Endpoint', 'مسیر API'), inspectRow.endpoint],
              [tr('Request Type / Kind', 'نوع درخواست'), `${inspectRow.type} · ${inspectRow.kind}`],
              [tr('Billing Mode', 'حالت محاسبه'), inspectRow.sourceType === 'local' ? 'Local ($0)' : 'Cloud USD'],
              [tr('Input / Output / Cache', 'ورودی / خروجی / کش'), `${inspectRow.input} / ${inspectRow.output} / ${inspectRow.cache}`],
              [tr('USD Cost', 'هزینه دلاری'), formatUsd(inspectRow.cost, lang, latinDigits, 4)],
              [tr('Latency', 'زمان پاسخ'), `${inspectRow.latency} ms`],
              [tr('HTTP Status', 'وضعیت HTTP'), String(inspectRow.status)],
              [tr('Client IP', 'آی‌پی کلاینت'), inspectRow.ip],
            ].map(([label, val]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 border-b border-[var(--m3-outline-subtle)] py-2"
              >
                <span className="text-[var(--m3-text-muted)]">{label}</span>
                <span className="font-mono font-medium text-[var(--m3-text)] ltr-isolate">{val}</span>
              </div>
            ))}
          </div>
        )}
      </Drawer>

      <ConfirmModal
        open={clearConfirmOpen}
        title={tr('Clear matching usage records?', 'پاکسازی رکوردهای مصرف منطبق؟')}
        impact={tr(
          `${filteredRows.length} usage record(s) matching your current filter will be permanently removed.`,
          `${formatNum(filteredRows.length, lang, latinDigits)} رکورد مصرف منطبق با فیلتر فعلی حذف خواهد شد.`
        )}
        description={tr('This action cannot be undone.', 'این عملیات قابل بازگشت نیست.')}
        confirmLabel={tr('Clear records', 'پاکسازی')}
        onConfirm={handleClearMatching}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </div>
  );
};
