'use client';

import React, { useMemo, useState } from 'react';
import { PageHeader, SegmentedControl } from '@ds/index.ts';
import { ArrowUpRight, BarChart3, Box, Cloud, Cpu, Flame, KeyRound, Plus, Shield, Terminal, TrendingUp, Users, } from 'lucide-react';
import { useNow } from '@shared/index.ts';
import { useWorkspace } from '@features/workspace';
import {
  buildTimeSeriesBuckets, computeTotals, getActiveRolesForUser, getDashboardInsights, getPeriodBounds, getUserModelAccessRows, getUserTotalAllocatedBudget, sortUserRolesByPriority, } from '@features/workspace';
import { DAY } from '@features/workspace';
import { formatCompact, formatNum, formatRelativeTime, formatUsd } from '@features/workspace';
import type { ChartMetric } from '@features/workspace';
import {
  CopyField } from '@features/workspace';
import { TimeSeriesChart } from '@features/workspace';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0];
  const second = parts[1]?.[0];
  if (first && second) return (first + second).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export const DashboardPage: React.FC = () => {
  const {
    db,
    currentUser,
    isManagerOrAdmin,
    navigate,
    lang,
    latinDigits,
    tr,
    loc,
  } = useWorkspace();

  const [adminWindow, setAdminWindow] = useState<'1h' | '24h' | '7d'>('24h');
  const [adminMetric, setAdminMetric] = useState<ChartMetric>('tokens');
  const [adminChartType, setAdminChartType] = useState<'area' | 'bar'>('area');

  const [memberWindow, setMemberWindow] = useState<'24h' | '7d' | '30d'>('7d');
  const [memberMetric, setMemberMetric] = useState<'tokens' | 'cost' | 'requests'>('tokens');

  const now = useNow();

  /* ============================================================
     ADMIN INSIGHTS DATA
     ============================================================ */
  const insights = useMemo(() => getDashboardInsights(db, now), [db, now]);

  const [adminStart, adminEnd] = useMemo(
    () => getPeriodBounds(adminWindow, undefined, now),
    [adminWindow, now]
  );
  const adminGranularity =
    adminWindow === '1h' ? 'minute' : adminWindow === '24h' ? 'hour' : 'day';
  const adminScopedUsage = useMemo(
    () => db.usage.filter((r) => r.time >= adminStart && r.time <= adminEnd),
    [db.usage, adminStart, adminEnd]
  );
  const adminTotals = useMemo(() => computeTotals(adminScopedUsage), [adminScopedUsage]);
  const adminBuckets = useMemo(
    () => buildTimeSeriesBuckets(adminScopedUsage, adminStart, adminEnd, adminGranularity),
    [adminScopedUsage, adminStart, adminEnd, adminGranularity]
  );

  /* ============================================================
     MEMBER (REGULAR USER) DATA
     ============================================================ */
  const userActiveRoles = useMemo(
    () =>
      currentUser
        ? sortUserRolesByPriority(
            getActiveRolesForUser(db, currentUser.id, now),
            currentUser.rulePriorityOrder
          )
        : [],
    [db, currentUser, now]
  );

  const memberModelRows = useMemo(
    () => (currentUser ? getUserModelAccessRows(db, currentUser.id, now) : []),
    [db, currentUser, now]
  );

  const memberUniqueModelCount = useMemo(
    () => new Set(memberModelRows.map((r) => r.modelId)).size,
    [memberModelRows]
  );

  const memberBudget = useMemo(
    () => (currentUser ? getUserTotalAllocatedBudget(db, currentUser.id, now) : null),
    [db, currentUser, now]
  );

  const memberKeysCount = useMemo(
    () => (currentUser ? db.keys.filter((k) => k.user === currentUser.id && k.active).length : 0),
    [db.keys, currentUser]
  );

  const memberTodayTotals = useMemo(() => {
    if (!currentUser) return computeTotals([]);
    return computeTotals(
      db.usage.filter((r) => r.user === currentUser.id && r.time >= now - DAY)
    );
  }, [db.usage, currentUser, now]);

  const [memberStart, memberEnd] = useMemo(
    () => getPeriodBounds(memberWindow, undefined, now),
    [memberWindow, now]
  );
  const memberGranularity = memberWindow === '24h' ? 'hour' : 'day';
  const memberScopedUsage = useMemo(
    () =>
      currentUser
        ? db.usage.filter(
            (r) => r.user === currentUser.id && r.time >= memberStart && r.time <= memberEnd
          )
        : [],
    [db.usage, currentUser, memberStart, memberEnd]
  );
  const memberTotals = useMemo(() => computeTotals(memberScopedUsage), [memberScopedUsage]);
  const memberBuckets = useMemo(
    () => buildTimeSeriesBuckets(memberScopedUsage, memberStart, memberEnd, memberGranularity),
    [memberScopedUsage, memberStart, memberEnd, memberGranularity]
  );

  /* ============================================================
     REGULAR USER VIEW ("My Home") — Available Models + Usage Charts
     ============================================================ */
  if (!isManagerOrAdmin && currentUser) {
    return (
      <div className="space-y-6 apple-stagger">
        <PageHeader
          title={tr(
            `Welcome back, ${loc(currentUser.name)}`,
            `خوش آمدید، ${loc(currentUser.name)}`
          )}
          subtitle={tr(
            'Your accessible AI models, assigned rules, budget status, and personal usage analytics.',
            'مدل‌های قابل دسترس، قوانین اختصاص‌یافته، وضعیت بودجه و تحلیل مصرف شخصی شما.'
          )}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('my-models')}
                className="m3-btn-outlined text-xs"
              >
                <Box className="h-4 w-4 text-[var(--m3-primary)]" />
                <span>{tr('My Models', 'مدل‌های من')}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('my-rules')}
                className="m3-btn-tonal text-xs"
              >
                <Shield className="h-4 w-4" />
                <span>{tr('My Rules', 'قوانین من')}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('keys', undefined, 'create')}
                className="m3-btn-filled text-xs"
              >
                <Plus className="h-4 w-4" />
                <span>{tr('Create API Key', 'ساخت کلید API')}</span>
              </button>
            </div>
          }
        />

        {/* Personal KPI Strip */}
        <section
          data-testid="member-kpi-strip"
          className="m3-card overflow-hidden grid divide-y divide-[var(--m3-outline-subtle)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x rtl:lg:divide-x-reverse"
        >
          <button
            type="button"
            onClick={() => navigate('my-models')}
            className="apple-interactive-glow group p-5 text-start hover:z-10 hover:bg-[var(--m3-surface-low)]/75"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--m3-text-secondary)]">
              <span>{tr('Available Models', 'مدل‌های در دسترس')}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--m3-text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--apple-blue)]" />
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold tabular-nums text-[var(--m3-text)]">
                {formatNum(memberUniqueModelCount, lang, latinDigits)}
              </span>
              <span className="text-xs text-[var(--m3-text-muted)]">
                {tr('unique models', 'مدل یکتا')}
              </span>
            </div>
            <div className="mt-1.5 text-xs text-[var(--m3-text-muted)] tabular-nums">
              {formatNum(memberModelRows.length, lang, latinDigits)}{' '}
              {tr('rule assignments', 'تخصیص در قوانین')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('my-rules')}
            className="apple-interactive-glow group p-5 text-start hover:z-10 hover:bg-[var(--m3-surface-low)]/75"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--m3-text-secondary)]">
              <span>{tr('My Active Rules', 'قوانین فعال من')}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--m3-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold tabular-nums text-[var(--m3-text)]">
                {formatNum(userActiveRoles.length, lang, latinDigits)}
              </span>
              <span className="text-xs text-[var(--m3-text-muted)]">
                {tr('rules', 'قانون')}
              </span>
            </div>
            <div className="mt-1.5 text-xs text-[var(--m3-text-muted)] tabular-nums">
              {formatNum(memberKeysCount, lang, latinDigits)}{' '}
              {tr('active API keys', 'کلید API فعال')}
            </div>
          </button>

          <div className="p-5">
            <div className="text-xs font-medium text-[var(--m3-text-secondary)]">
              {tr("Today's Usage", 'مصرف امروز')}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold tabular-nums text-[var(--m3-text)]">
                {formatCompact(memberTodayTotals.tokens, lang, latinDigits)}
              </span>
              <span className="text-xs text-[var(--m3-text-muted)]">
                {tr('tokens', 'توکن')}
              </span>
            </div>
            <div className="mt-1.5 text-xs text-[var(--m3-text-muted)] tabular-nums ltr-isolate">
              {formatUsd(memberTodayTotals.cost, lang, latinDigits)} ·{' '}
              {formatNum(memberTodayTotals.count, lang, latinDigits)} {tr('req', 'درخواست')}
            </div>
          </div>

          <div className="p-5">
            <div className="text-xs font-medium text-[var(--m3-text-secondary)]">
              {tr('Daily Allocated Budget', 'بودجه روزانه تخصیص‌یافته')}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold tabular-nums text-[var(--m3-text)] ltr-isolate">
                {memberBudget && memberBudget.totalDailyUsd > 0
                  ? formatUsd(memberBudget.totalDailyUsd, lang, latinDigits)
                  : tr('Unlimited', 'نامحدود')}
              </span>
              {memberBudget && memberBudget.totalDailyUsd > 0 && (
                <span className="text-xs text-[var(--m3-text-muted)] ltr-isolate">
                  ({formatUsd(memberBudget.usedDailyUsd, lang, latinDigits)} {tr('used', 'مصرف')})
                </span>
              )}
            </div>
            <div className="mt-1.5 text-xs text-[var(--m3-text-muted)] tabular-nums">
              {memberBudget && memberBudget.totalDailyLocalTokens > 0
                ? `${formatCompact(memberBudget.usedDailyLocalTokens, lang, latinDigits)} / ${formatCompact(
                    memberBudget.totalDailyLocalTokens,
                    lang,
                    latinDigits
                  )} ${tr('local tok', 'توکن محلی')}`
                : tr('Combined across assigned rules', 'مجموع تمام قوانین فعال شما')}
            </div>
          </div>
        </section>

        {/* Personal Gateway Card */}
        <section className="m3-card p-5">
          <div className="grid gap-4 lg:grid-cols-[1.2fr_auto] lg:items-end">
            <CopyField
              label={tr(
                'Your On-Premise API Gateway Base URL',
                'نشانی پایه درگاه API درون‌سازمانی شما'
              )}
              value={db.settings.gateway}
              hint={tr(
                'Use this Base URL with any of your personal API keys in Claude Code, Codex CLI, or OpenCode.',
                'از این نشانی همراه با کلید شخصی خود در ابزارهایی مثل Claude Code، Codex CLI یا OpenCode استفاده کنید.'
              )}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('keys', undefined, 'use-guide')}
                className="m3-btn-outlined text-xs"
              >
                <Terminal className="h-4 w-4 text-[var(--m3-primary)]" />
                <span>{tr('Use Key Guide', 'راهنمای اتصال')}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('keys')}
                className="m3-btn-tonal text-xs"
              >
                <KeyRound className="h-4 w-4" />
                <span>{tr('My API Keys', 'کلیدهای من')}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Available Models Snapshot + Usage Chart */}
        <section className="grid gap-5 lg:grid-cols-12">
          {/* Available Models List */}
          <div className="m3-card flex flex-col justify-between p-5 lg:col-span-5">
            <div>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--m3-text)]">
                    {tr('Available Models', 'مدل‌های در دسترس شما')}
                  </h2>
                  <p className="text-xs text-[var(--m3-text-muted)]">
                    {tr(
                      'Models you can call right now through your assigned rules.',
                      'مدل‌هایی که هم‌اکنون از طریق قوانین خود مجاز به استفاده هستید.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('my-models')}
                  className="shrink-0 text-xs font-semibold text-[var(--m3-primary)] hover:underline"
                >
                  {tr('All models →', 'همه مدل‌ها ←')}
                </button>
              </div>

              {memberModelRows.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--m3-text-muted)]">
                  {tr(
                    'No models assigned yet. Ask your administrator to add you to a rule.',
                    'هنوز مدلی به شما اختصاص داده نشده است.'
                  )}
                </p>
              ) : (
                <div className="divide-y divide-[var(--m3-outline-subtle)]">
                  {memberModelRows.slice(0, 7).map((row) => (
                    <div
                      key={row.rowKey}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {row.modelType === 'local' ? (
                            <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--m3-success)]" />
                          ) : (
                            <Cloud className="h-3.5 w-3.5 shrink-0 text-[var(--m3-primary)]" />
                          )}
                          <span className="truncate font-mono text-xs font-semibold text-[var(--m3-text)] ltr-isolate">
                            {row.modelId}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[var(--m3-text-muted)]">
                          {loc(row.roleName)} ·{' '}
                          {row.roleBudgetCap
                            ? `${formatNum(row.roleBudgetPct, lang, latinDigits)}% ${tr(
                                'budget used',
                                'بودجه مصرف‌شده'
                              )}`
                            : tr('Unlimited budget', 'بودجه نامحدود')}
                        </div>
                      </div>
                      <div className="shrink-0 text-end font-mono text-[11px] tabular-nums">
                        <div className="font-semibold text-[var(--m3-text)]">
                          {formatCompact(row.modelTokensToday, lang, latinDigits)}{' '}
                          <span className="font-sans font-normal text-[var(--m3-text-muted)]">
                            {tr('tok', 'توکن')}
                          </span>
                        </div>
                        <div className="text-[var(--m3-text-muted)] ltr-isolate">
                          {row.modelType === 'local'
                            ? tr('Local ($0)', 'محلی')
                            : formatUsd(row.modelCostToday, lang, latinDigits, 3)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {memberModelRows.length > 7 && (
              <div className="mt-3 border-t border-[var(--m3-outline-subtle)] pt-3 text-xs text-[var(--m3-text-muted)]">
                {tr(
                  `+${memberModelRows.length - 7} more accessible model entries in My Models.`,
                  `+${formatNum(memberModelRows.length - 7, lang, latinDigits)} مورد دیگر در بخش مدل‌های من.`
                )}
              </div>
            )}
          </div>

          {/* Personal Usage Chart */}
          <div className="m3-card overflow-hidden lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3.5">
              <h2 className="font-display text-[15px] font-semibold tracking-tight text-[var(--apple-text)]">
                {tr('Your Usage Trend', 'روند مصرف شما')}
              </h2>
              <SegmentedControl
                size="sm"
                ariaLabel={tr('Time range', 'بازه زمانی')}
                value={memberWindow}
                onChange={setMemberWindow}
                options={[
                  { id: '24h', label: tr('24h', '۲۴ ساعت') },
                  { id: '7d', label: tr('7d', '۷ روز') },
                  { id: '30d', label: tr('30d', '۳۰ روز') },
                ]}
              />
            </div>

            <div
              role="group"
              aria-label={tr('Select usage metric', 'انتخاب شاخص مصرف')}
              className="grid grid-cols-3 divide-x divide-[var(--apple-separator)] border-y border-[var(--apple-separator)] rtl:divide-x-reverse"
            >
              {(
                [
                  {
                    id: 'tokens',
                    label: tr('Tokens', 'توکن'),
                    value: formatCompact(memberTotals.tokens, lang, latinDigits),
                  },
                  {
                    id: 'cost',
                    label: tr('Cloud Spend', 'هزینه ابری'),
                    value: formatUsd(memberTotals.cost, lang, latinDigits),
                    ltr: true,
                  },
                  {
                    id: 'requests',
                    label: tr('Requests', 'درخواست'),
                    value: formatNum(memberTotals.count, lang, latinDigits),
                  },
                ] satisfies ReadonlyArray<{ id: 'tokens' | 'cost' | 'requests'; label: string; value: string; ltr?: boolean }>
              ).map((tab) => {
                const active = memberMetric === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMemberMetric(tab.id)}
                    className={`group relative flex flex-col items-start px-4 py-3 text-start transition-colors duration-150 ${
                      active
                        ? 'bg-[var(--apple-blue-tint)]/30 dark:bg-[var(--apple-blue-tint)]/20'
                        : 'hover:bg-[var(--apple-row-hover)]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--apple-text-muted)]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full transition-colors ${
                          active
                            ? 'bg-[var(--apple-blue)]'
                            : 'bg-[var(--apple-separator-strong)] group-hover:bg-[var(--apple-text-muted)]'
                        }`}
                      />
                      <span className={active ? 'text-[var(--apple-text-secondary)]' : ''}>
                        {tab.label}
                      </span>
                    </span>
                    <span
                      className={`font-display mt-1 text-[18px] font-bold tracking-tight tabular-nums ${
                        tab.ltr ? 'ltr-isolate' : ''
                      } ${active ? 'text-[var(--apple-text)]' : 'text-[var(--apple-text-secondary)]'}`}
                    >
                      {tab.value}
                    </span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--apple-blue)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="px-5 pt-4 pb-5">
              <TimeSeriesChart
                buckets={memberBuckets}
                metric={memberMetric}
                chartType="area"
                granularity={memberGranularity}
                height={280}
                viewWidth={960}
              />
            </div>
          </div>
        </section>
      </div>
    );
  }

  /* ============================================================
     ADMIN / MANAGER VIEW — Minimalist Live Workspace Insights
     ============================================================ */
  const maxConsumerTokens = Math.max(
    1,
    ...insights.topConsumersLastHour.map((c) => c.tokens)
  );
  const maxModelTokens = Math.max(
    1,
    ...insights.topModels24h.map((m) => m.tokens)
  );

  return (
    <div className="space-y-6 apple-stagger">
      <PageHeader
        title={tr('Workspace Overview', 'نمای کلی فضای کاری')}
        subtitle={tr(
          'Live user activity, past-hour token consumption leaders, dual USD & token spend, and model demand.',
          'فعالیت زنده کاربران، بیشترین مصرف‌کنندگان توکن در یک ساعت گذشته، مصرف دلاری و توکنی و تقاضای مدل‌ها.'
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('usage')}
              className="m3-btn-tonal text-xs"
            >
              <span>{tr('Full Analytics', 'تحلیل کامل مصرف')}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('role-wizard')}
              className="m3-btn-filled text-xs"
            >
              <Plus className="h-4 w-4" />
              <span>{tr('New Rule', 'قانون جدید')}</span>
            </button>
          </div>
        }
      />

      {/* 1. LIVE KPI STRIP (4 calm hairline-divided metrics) */}
      <section
        data-testid="admin-insights-strip"
        className="m3-card overflow-hidden grid divide-y divide-[var(--m3-outline-subtle)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x rtl:lg:divide-x-reverse"
      >
        <button
          type="button"
          onClick={() => navigate('users')}
          className="apple-interactive-glow group p-5 text-start hover:z-10 hover:bg-[var(--m3-surface-low)]/75"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--m3-text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--apple-green-solid)] opacity-65" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--apple-green-solid)]" />
              </span>
              {tr('Online Users', 'کاربران آنلاین')}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--m3-text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--apple-blue)]" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-[var(--m3-text)]">
              {formatNum(insights.onlineUsers.length, lang, latinDigits)}
              <span className="text-base font-medium text-[var(--m3-text-muted)]">
                /{formatNum(insights.totalActiveUsers, lang, latinDigits)}
              </span>
            </span>
            <span className="text-xs font-medium text-[var(--m3-success)]">
              {tr('active now', 'فعال اکنون')}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-[var(--m3-text-muted)] tabular-nums">
            {formatNum(
              Math.round(
                (insights.onlineUsers.length / Math.max(1, insights.totalActiveUsers)) * 100
              ),
              lang,
              latinDigits
            )}
            % {tr('of active workspace', 'از کاربران فعال')}
          </div>
        </button>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--m3-text-secondary)]">
            <span>{tr('Past Hour Burn', 'مصرف ۱ ساعت گذشته')}</span>
            <Flame className="h-3.5 w-3.5 text-[var(--m3-warning)]" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-[var(--m3-text)]">
              {formatCompact(insights.tokensLastHour, lang, latinDigits)}
            </span>
            <span className="text-xs text-[var(--m3-text-muted)]">{tr('tokens', 'توکن')}</span>
          </div>
          <div className="mt-1.5 text-xs text-[var(--m3-text-muted)] tabular-nums ltr-isolate">
            {formatUsd(insights.costLastHour, lang, latinDigits)} ·{' '}
            {formatNum(insights.requestsLastHour, lang, latinDigits)}{' '}
            {tr('requests', 'درخواست')}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('usage')}
          className="apple-interactive-glow group p-5 text-start hover:z-10 hover:bg-[var(--m3-surface-low)]/75"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--m3-text-secondary)]">
            <span>{tr('Today · Tokens & Cloud $', 'امروز · توکن و هزینه دلاری')}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--m3-text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--apple-blue)]" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-bold tabular-nums text-[var(--m3-text)] ltr-isolate">
              {formatUsd(insights.costToday, lang, latinDigits)}
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[var(--m3-primary)]">
              {formatCompact(insights.tokensToday, lang, latinDigits)} {tr('tok', 'توکن')}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-[var(--m3-text-muted)] tabular-nums ltr-isolate">
            {tr('7d:', '۷ روز:')} {formatUsd(insights.cost7d, lang, latinDigits)} ·{' '}
            {formatCompact(insights.tokens7d, lang, latinDigits)} {tr('tok', 'توکن')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('roles')}
          className="apple-interactive-glow group p-5 text-start hover:z-10 hover:bg-[var(--m3-surface-low)]/75"
        >
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--m3-text-secondary)]">
            <span>{tr('Rules & Model Reach', 'قوانین و مدل‌های فعال')}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--m3-text-muted)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--apple-blue)]" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums text-[var(--m3-text)]">
              {formatNum(insights.activeRulesCount, lang, latinDigits)}
              <span className="text-base font-medium text-[var(--m3-text-muted)]">
                /{formatNum(insights.totalRulesCount, lang, latinDigits)}
              </span>
            </span>
            <span className="text-xs text-[var(--m3-text-muted)]">
              {tr('active rules', 'قانون فعال')}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-[var(--m3-text-muted)] tabular-nums">
            {formatNum(insights.availableModelsCount, lang, latinDigits)}{' '}
            {tr('unique models available', 'مدل یکتای آماده')}
          </div>
        </button>
      </section>

      {/* 2. LIVE INSIGHTS ROW: Past-Hour Top Consumer Leaderboard + Online Users & Top Models */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Past-Hour Top Consumers Card */}
        <div
          data-testid="past-hour-consumers"
          className="m3-card flex flex-col justify-between p-5 lg:col-span-7"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[15px] font-semibold tracking-tight text-[var(--apple-text)]">
                {tr('Past-Hour Top Token Consumers', 'بیشترین مصرف‌کنندگان توکن در ۱ ساعت گذشته')}
              </h2>
              <button
                type="button"
                onClick={() => navigate('usage')}
                className="shrink-0 whitespace-nowrap text-xs font-medium text-[var(--apple-blue)] hover:underline"
              >
                {tr('Full usage →', 'گزارش کامل ←')}
              </button>
            </div>

            {insights.topConsumersLastHour.length === 0 ? (
              <div className="rounded-2xl bg-[var(--apple-fill-quaternary)] p-8 text-center text-xs text-[var(--apple-text-muted)]">
                {tr(
                  'No requests recorded in the past hour.',
                  'در یک ساعت گذشته درخواستی ثبت نشده است.'
                )}
              </div>
            ) : (
              <div className="space-y-0.5">
                {insights.topConsumersLastHour.map((entry, idx) => {
                  const isLeader = idx === 0;
                  const pct = Math.max(8, Math.round((entry.tokens / maxConsumerTokens) * 100));
                  const isLocalOnly = entry.cost === 0;
                  return (
                    <button
                      key={entry.user.id}
                      type="button"
                      onClick={() => navigate('user-detail', entry.user.id)}
                      className="apple-interactive-glow group -mx-2.5 flex w-[calc(100%+1.25rem)] items-center gap-3 rounded-[14px] px-2.5 py-3.5 text-start transition-colors hover:bg-[var(--apple-row-hover)]"
                    >
                      <span
                        className={`w-5 shrink-0 text-center font-mono text-[11.5px] tabular-nums ${
                          isLeader
                            ? 'font-semibold text-[var(--apple-blue)]'
                            : 'font-medium text-[var(--apple-text-muted)]'
                        }`}
                      >
                        {formatNum(idx + 1, lang, latinDigits)}
                      </span>

                      <span
                        className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                          isLeader
                            ? 'bg-[var(--apple-blue-tint)] text-[var(--apple-blue)]'
                            : 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text-secondary)]'
                        }`}
                      >
                        {getInitials(loc(entry.user.name))}
                        {entry.user.online && (
                          <span className="absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--apple-surface)] bg-[var(--apple-green)]" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="flex min-w-0 items-baseline gap-2">
                            <span className="truncate text-[13px] font-semibold text-[var(--apple-text)]">
                              {loc(entry.user.name)}
                            </span>
                            <span className="hidden truncate font-mono text-[11px] text-[var(--apple-text-muted)] ltr-isolate sm:inline">
                              {entry.topModel}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-baseline gap-1.5 font-mono text-[12px] tabular-nums">
                            <span className="font-semibold text-[var(--apple-text)]">
                              {formatCompact(entry.tokens, lang, latinDigits)}{' '}
                              <span className="text-[11px] font-normal text-[var(--apple-text-muted)]">
                                {tr('tok', 'توکن')}
                              </span>
                            </span>
                            <span aria-hidden="true" className="text-[var(--apple-text-muted)]/50">
                              ·
                            </span>
                            {isLocalOnly ? (
                              <span className="font-sans text-[11px] font-medium text-[var(--apple-green)]">
                                {tr('Local', 'محلی')}
                              </span>
                            ) : (
                              <span className="text-[11.5px] text-[var(--apple-text-secondary)] ltr-isolate">
                                {formatUsd(entry.cost, lang, latinDigits)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--apple-fill-tertiary)]">
                            <div
                              className={`h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isLocalOnly
                                  ? 'bg-[var(--apple-green)]'
                                  : isLeader
                                  ? 'bg-[var(--apple-blue)]'
                                  : 'bg-[var(--apple-blue)]/70'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-[var(--apple-text-muted)]">
                            {formatNum(entry.requests, lang, latinDigits)}{' '}
                            {tr('req', 'درخواست')}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {insights.topConsumersLastHour.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--apple-separator)] pt-3 text-[11.5px] text-[var(--apple-text-muted)] tabular-nums">
              <span>
                {tr(
                  `${formatNum(insights.topConsumersLastHour.length, lang, latinDigits)} active consumers · past 60m`,
                  `${formatNum(insights.topConsumersLastHour.length, lang, latinDigits)} مصرف‌کننده فعال · ۶۰ دقیقه گذشته`
                )}
              </span>
              <span className="font-mono text-[var(--apple-text-secondary)] ltr-isolate">
                {formatCompact(insights.tokensLastHour, lang, latinDigits)} {tr('tok', 'توکن')} ·{' '}
                {formatUsd(insights.costLastHour, lang, latinDigits)} ·{' '}
                {formatNum(insights.requestsLastHour, lang, latinDigits)} {tr('req', 'درخواست')}
              </span>
            </div>
          )}
        </div>

        {/* Right Column: Online Users Now + Top Models (24h) */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Online Users Card */}
          <div className="m3-card p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[var(--m3-success)]" />
                <h2 className="font-display text-sm font-semibold text-[var(--m3-text)]">
                  {tr('Online Now', 'کاربران آنلاین اکنون')}
                </h2>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--m3-success)]">
                {formatNum(insights.onlineUsers.length, lang, latinDigits)}{' '}
                {tr('online', 'آنلاین')}
              </span>
            </div>
            <div className="space-y-0.5">
              {insights.onlineUsers.slice(0, 5).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => navigate('user-detail', u.id)}
                  className="apple-interactive-glow -mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-2 rounded-xl px-2 py-2 text-start hover:bg-[var(--m3-surface-low)]/85"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--m3-surface-high)] text-[11px] font-semibold text-[var(--m3-text)]">
                      {getInitials(loc(u.name))}
                      <span className="absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--m3-surface)] bg-[var(--m3-success)]" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[var(--m3-text)]">
                        {loc(u.name)}
                      </div>
                      <div className="truncate font-mono text-[10.5px] text-[var(--m3-text-muted)] ltr-isolate">
                        {u.email}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] text-[var(--m3-text-muted)]">
                    {formatRelativeTime(u.lastActivity, lang, latinDigits, now)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Top Models 24h Card */}
          <div className="m3-card p-5 flex-1">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-[var(--m3-text)]">
                {tr('Most Used Models (24h)', 'پرمصرف‌ترین مدل‌ها (۲۴ ساعت)')}
              </h2>
              <button
                type="button"
                onClick={() => navigate('models')}
                className="text-xs font-semibold text-[var(--m3-primary)] hover:underline"
              >
                {tr('Models →', 'مدل‌ها ←')}
              </button>
            </div>
            <div className="space-y-3">
              {insights.topModels24h.map((m) => {
                const pct = Math.max(6, Math.round((m.tokens / maxModelTokens) * 100));
                return (
                  <div key={m.model} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        {m.sourceType === 'local' ? (
                          <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--m3-success)]" />
                        ) : (
                          <Cloud className="h-3.5 w-3.5 shrink-0 text-[var(--m3-primary)]" />
                        )}
                        <span className="truncate font-mono text-[11.5px] font-semibold text-[var(--m3-text)] ltr-isolate">
                          {m.model}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--m3-text-secondary)] ltr-isolate">
                        {formatCompact(m.tokens, lang, latinDigits)} ·{' '}
                        {m.sourceType === 'local'
                          ? tr('Local', 'محلی')
                          : formatUsd(m.cost, lang, latinDigits)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--m3-surface-high)]">
                      <div
                        className={`h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          m.sourceType === 'local'
                            ? 'bg-[var(--m3-success)]'
                            : 'bg-[var(--m3-primary)]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE WORKSPACE ACTIVITY CHART (Interactive KPI Metric Tabs + Minimal Controls) */}
      <section className="m3-card overflow-hidden">
        {/* Clean Single-Row Card Header: Title on start, Timeframe + Icon-Only Chart Style on end */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4">
          <h2 className="font-display text-[15px] font-semibold tracking-tight text-[var(--apple-text)]">
            {tr('Workspace Usage Activity', 'روند مصرف فضای کاری')}
          </h2>

          <div className="flex items-center gap-2">
            <SegmentedControl
              size="sm"
              ariaLabel={tr('Time range', 'بازه زمانی')}
              value={adminWindow}
              onChange={setAdminWindow}
              options={[
                { id: '1h', label: tr('1h', '۱ ساعت') },
                { id: '24h', label: tr('24h', '۲۴ ساعت') },
                { id: '7d', label: tr('7d', '۷ روز') },
              ]}
            />

            <div
              role="group"
              aria-label={tr('Chart type', 'نوع نمودار')}
              className="inline-flex items-center gap-0.5 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-fill-quaternary)] p-[3px]"
            >
              <button
                type="button"
                aria-pressed={adminChartType === 'area'}
                aria-label={tr('Area chart', 'نمودار خطی')}
                title={tr('Area chart', 'نمودار خطی')}
                onClick={() => setAdminChartType('area')}
                className={`inline-flex h-[24px] w-[28px] items-center justify-center rounded-full transition-all duration-200 ${
                  adminChartType === 'area'
                    ? 'border border-[var(--apple-separator)] bg-[var(--apple-surface)] text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-[var(--apple-text-muted)] hover:text-[var(--apple-text)]'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-pressed={adminChartType === 'bar'}
                aria-label={tr('Bar chart', 'نمودار ستونی')}
                title={tr('Bar chart', 'نمودار ستونی')}
                onClick={() => setAdminChartType('bar')}
                className={`inline-flex h-[24px] w-[28px] items-center justify-center rounded-full transition-all duration-200 ${
                  adminChartType === 'bar'
                    ? 'border border-[var(--apple-separator)] bg-[var(--apple-surface)] text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-[var(--apple-text-muted)] hover:text-[var(--apple-text)]'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Metric Tabs — KPI summaries double as direct chart series switchers */}
        <div
          role="group"
          aria-label={tr('Select chart metric', 'انتخاب شاخص نمودار')}
          className="grid grid-cols-2 border-y border-[var(--apple-separator)] sm:grid-cols-4 sm:divide-x sm:divide-[var(--apple-separator)] rtl:sm:divide-x-reverse"
        >
          {(
            [
              {
                id: 'tokens',
                label: tr('Tokens', 'توکن'),
                value: formatCompact(adminTotals.tokens, lang, latinDigits),
              },
              {
                id: 'cost',
                label: tr('Cloud Spend', 'هزینه ابری'),
                value: formatUsd(adminTotals.cost, lang, latinDigits),
                ltr: true,
              },
              {
                id: 'requests',
                label: tr('Requests', 'درخواست'),
                value: formatNum(adminTotals.count, lang, latinDigits),
              },
              {
                id: 'latency',
                label: tr('Avg Latency', 'میانگین تأخیر'),
                value: `${formatNum(adminTotals.latency, lang, latinDigits)} ms`,
                ltr: true,
              },
            ] satisfies ReadonlyArray<{ id: ChartMetric; label: string; value: string; ltr?: boolean }>
          ).map((tab, idx) => {
            const active = adminMetric === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setAdminMetric(tab.id)}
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
                    {tab.label}
                  </span>
                </span>
                <span
                  className={`font-display mt-1.5 text-[24px] font-bold tracking-tight tabular-nums ${
                    tab.ltr ? 'ltr-isolate' : ''
                  } ${
                    active ? 'text-[var(--apple-text)]' : 'text-[var(--apple-text-secondary)]'
                  }`}
                >
                  {tab.value}
                </span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--apple-blue)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Chart Canvas */}
        <div className="px-6 pt-5 pb-6">
          <TimeSeriesChart
            buckets={adminBuckets}
            metric={adminMetric}
            chartType={adminChartType}
            granularity={adminGranularity}
            height={290}
            viewWidth={980}
          />
        </div>
      </section>
    </div>
  );
};
