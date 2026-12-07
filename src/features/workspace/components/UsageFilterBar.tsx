'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { isNode } from '@shared/index.ts';
import { useWorkspace } from '../hooks/WorkspaceContext.tsx';
import { formatNum, PERIOD_OPTIONS } from '../domain/i18n.ts';
import type { AccessRole, ApiKey, PeriodPreset } from '../domain/types.ts';

export interface UsageFilterState {
  period: PeriodPreset;
  customSince: string;
  customUntil: string;
  userFilter: string;
  groupFilter: string;
  roleFilter: string;
  modelFilter: string;
  sourceFilter: string;
  keyFilter: string;
  reqTypeFilter: 'all' | 'stream' | 'sync';
  reqKindFilter: 'all' | 'inference' | 'compaction';
  billingModeFilter: 'all' | 'cloud' | 'local';
  statusFilter: 'all' | '200' | '429' | '503';
  ipQuery: string;
  minLatency: string;
}

interface UsageFilterBarProps {
  filters: UsageFilterState;
  isManagerOrAdmin: boolean;
  allModels: string[];
  filterableKeys: ApiKey[];
  filterableRoles: AccessRole[];
  matchingCount: number;
  onPeriodChange: (next: PeriodPreset) => void;
  onCustomRangeChange: (since: string, until: string) => void;
  onUserChange: (next: string) => void;
  onGroupChange: (next: string) => void;
  onKeyChange: (next: string) => void;
  onRoleChange: (next: string) => void;
  onModelChange: (next: string) => void;
  onSourceChange: (next: string) => void;
  onReqTypeChange: (next: 'all' | 'stream' | 'sync') => void;
  onReqKindChange: (next: 'all' | 'inference' | 'compaction') => void;
  onBillingModeChange: (next: 'all' | 'cloud' | 'local') => void;
  onStatusChange: (next: 'all' | '200' | '429' | '503') => void;
  onIpQueryChange: (next: string) => void;
  onMinLatencyChange: (next: string) => void;
  onResetAll: () => void;
}

const QUICK_PERIODS: Array<{ id: PeriodPreset; en: string; fa: string }> = [
  { id: '1h', en: '1h', fa: '۱ ساعت' },
  { id: '24h', en: '24h', fa: '۲۴ ساعت' },
  { id: '7d', en: '7d', fa: '۷ روز' },
  { id: '30d', en: '30d', fa: '۳۰ روز' },
];

const LIVE_PERIODS: Array<{ id: PeriodPreset; en: string; fa: string }> = [
  { id: '1m', en: '1m', fa: '۱ دقیقه' },
  { id: '5m', en: '5m', fa: '۵ دقیقه' },
  { id: '15m', en: '15m', fa: '۱۵ دقیقه' },
];

const CALENDAR_PERIODS: Array<{ id: PeriodPreset; en: string; fa: string }> = [
  { id: 'today', en: 'Today', fa: 'امروز' },
  { id: 'yesterday', en: 'Yesterday', fa: 'دیروز' },
  { id: '14d', en: '14d', fa: '۱۴ روز' },
  { id: 'month', en: 'This month', fa: 'این ماه' },
  { id: 'prevMonth', en: 'Last month', fa: 'ماه قبل' },
];

const QUICK_SET = new Set<PeriodPreset>(['1h', '24h', '7d', '30d']);

const ACTIVE_PILL_CLS =
  'border border-[var(--apple-separator)] bg-[var(--apple-surface)] font-semibold text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]';

const INACTIVE_PILL_CLS =
  'border border-transparent font-medium text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)]';

const SELECT_CLS =
  'h-9 w-full rounded-[10px] border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3 text-xs font-medium text-[var(--apple-text)] outline-none transition-colors focus:border-[var(--apple-blue)]';

const INPUT_CLS =
  'h-9 w-full rounded-[10px] border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3 font-mono text-xs text-[var(--apple-text)] placeholder:text-[var(--apple-text-muted)] outline-none transition-colors focus:border-[var(--apple-blue)]';

function MiniSegment<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (next: T) => void;
  options: Array<{ id: T; label: string }>;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="grid w-full gap-0.5 rounded-[10px] border border-[var(--apple-separator)] bg-[var(--apple-fill-quaternary)] p-[2px]"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`h-7 truncate rounded-[8px] px-1.5 text-[11px] transition-all duration-150 ${
              active
                ? 'border border-[var(--apple-separator)] bg-[var(--apple-surface)] font-semibold text-[var(--apple-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:border-white/12 dark:bg-[#2F323A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                : 'border border-transparent font-medium text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function getActiveUsageFilters(
  filters: UsageFilterState,
  db: ReturnType<typeof useWorkspace>['db'],
  isManagerOrAdmin: boolean,
  tr: (en: string, fa: string) => string,
  loc: (val: string | [string, string] | undefined) => string
): Array<{ id: string; category: string; value: string }> {
  const chips: Array<{ id: string; category: string; value: string }> = [];
  if (isManagerOrAdmin && filters.userFilter !== 'all') {
    const u = db.users.find((x) => x.id === filters.userFilter);
    chips.push({ id: 'user', category: tr('User', 'کاربر'), value: loc(u?.name) || filters.userFilter });
  }
  if (isManagerOrAdmin && filters.groupFilter !== 'all') {
    const g = db.groups.find((x) => x.id === filters.groupFilter);
    chips.push({ id: 'group', category: tr('Group', 'گروه'), value: loc(g?.name) || filters.groupFilter });
  }
  if (filters.keyFilter !== 'all') {
    const k = db.keys.find((x) => x.id === filters.keyFilter);
    chips.push({
      id: 'key',
      category: tr('API Key', 'کلید API'),
      value: k ? k.name : filters.keyFilter,
    });
  }
  if (filters.roleFilter !== 'all') {
    const r = db.roles.find((x) => x.id === filters.roleFilter);
    chips.push({ id: 'role', category: tr('Rule', 'قانون'), value: loc(r?.name) || filters.roleFilter });
  }
  if (filters.modelFilter !== 'all') {
    chips.push({ id: 'model', category: tr('Model', 'مدل'), value: filters.modelFilter });
  }
  if (isManagerOrAdmin && filters.sourceFilter !== 'all') {
    const s = db.sources.find((x) => x.id === filters.sourceFilter);
    chips.push({ id: 'source', category: tr('Source', 'منبع'), value: loc(s?.name) || filters.sourceFilter });
  }
  if (filters.billingModeFilter !== 'all') {
    chips.push({
      id: 'billing',
      category: tr('Billing', 'محاسبه'),
      value: filters.billingModeFilter === 'cloud' ? tr('Cloud (USD)', 'ابری') : tr('Local ($0)', 'محلی'),
    });
  }
  if (filters.statusFilter !== 'all') {
    chips.push({ id: 'status', category: tr('HTTP', 'کد HTTP'), value: filters.statusFilter });
  }
  if (filters.reqTypeFilter !== 'all') {
    chips.push({
      id: 'type',
      category: tr('Delivery', 'ارسال'),
      value: filters.reqTypeFilter === 'stream' ? 'Stream' : 'Sync',
    });
  }
  if (filters.reqKindFilter !== 'all') {
    chips.push({
      id: 'kind',
      category: tr('Kind', 'ماهیت'),
      value: filters.reqKindFilter === 'inference' ? 'Inference' : 'Compaction',
    });
  }
  if (filters.ipQuery.trim()) {
    chips.push({ id: 'ip', category: 'IP', value: filters.ipQuery.trim() });
  }
  if (filters.minLatency.trim() && Number(filters.minLatency) > 0) {
    chips.push({
      id: 'latency',
      category: tr('Latency', 'تأخیر'),
      value: `≥ ${filters.minLatency} ms`,
    });
  }
  return chips;
}

export const UsageFilterControls: React.FC<UsageFilterBarProps> = ({
  filters,
  isManagerOrAdmin,
  allModels,
  filterableKeys,
  filterableRoles,
  matchingCount,
  onPeriodChange,
  onCustomRangeChange,
  onUserChange,
  onGroupChange,
  onKeyChange,
  onRoleChange,
  onModelChange,
  onSourceChange,
  onReqTypeChange,
  onReqKindChange,
  onBillingModeChange,
  onStatusChange,
  onIpQueryChange,
  onMinLatencyChange,
  onResetAll,
}) => {
  const { db, lang, latinDigits, tr, loc } = useWorkspace();
  const [rangeOpen, setRangeOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!rangeOpen && !filterOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && isNode(e.target) && !rootRef.current.contains(e.target)) {
        setRangeOpen(false);
        setFilterOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRangeOpen(false);
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [rangeOpen, filterOpen]);

  const activeChips = getActiveUsageFilters(filters, db, isManagerOrAdmin, tr, loc);
  const activeCount = activeChips.length;
  const isCustomOrLive = !QUICK_SET.has(filters.period);

  const customButtonLabel = (() => {
    if (filters.period === 'custom') return tr('Custom', 'دلخواه');
    const live = LIVE_PERIODS.find((p) => p.id === filters.period);
    if (live) return tr(live.en, live.fa);
    const cal = CALENDAR_PERIODS.find((p) => p.id === filters.period);
    return cal ? tr(cal.en, cal.fa) : null;
  })();

  const activePeriodLabel =
    loc(PERIOD_OPTIONS.find(([id]) => id === filters.period)?.[1]) || filters.period;

  return (
    <div ref={rootRef} className="relative flex flex-wrap items-center gap-2.5">
      {/* 1. Liquid Glass Timeframe Capsule */}
      <div className="relative">
        <div
          role="group"
          aria-label={tr('Timeframe', 'بازه زمانی')}
          className="apple-glass-pill no-scrollbar inline-flex h-10 max-w-full items-center gap-0.5 overflow-x-auto overflow-y-hidden rounded-full p-[3px]"
        >
          {QUICK_PERIODS.map((p) => {
            const active = filters.period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onPeriodChange(p.id);
                  setRangeOpen(false);
                }}
                className={`inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 text-xs transition-all duration-200 ${
                  active ? ACTIVE_PILL_CLS : INACTIVE_PILL_CLS
                }`}
              >
                {tr(p.en, p.fa)}
              </button>
            );
          })}

          <span
            aria-hidden="true"
            className="mx-0.5 h-4 w-px shrink-0 bg-[var(--apple-separator)]"
          />

          <button
            type="button"
            aria-expanded={rangeOpen}
            aria-haspopup="dialog"
            aria-label={tr('More time ranges & custom dates', 'بازه‌های زمانی بیشتر و تاریخ دلخواه')}
            title={activePeriodLabel}
            onClick={() => {
              setRangeOpen((v) => !v);
              setFilterOpen(false);
            }}
            className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs transition-all duration-200 ${
              isCustomOrLive || rangeOpen ? ACTIVE_PILL_CLS : INACTIVE_PILL_CLS
            }`}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            {customButtonLabel && <span>{customButtonLabel}</span>}
          </button>
        </div>

        {/* Liquid Glass Timeframe Popover */}
        {rangeOpen && (
          <div
            role="dialog"
            aria-label={tr('Select time range', 'انتخاب بازه زمانی')}
            className="apple-glass-popover apple-popover-enter absolute start-0 top-[calc(100%+10px)] z-50 w-[min(92vw,320px)] rounded-[22px] p-4"
          >
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-[11.5px] font-semibold text-[var(--apple-text-secondary)]">
                  {tr('Live Precision', 'دقت لحظه‌ای')}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {LIVE_PERIODS.map((p) => {
                    const active = filters.period === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          onPeriodChange(p.id);
                          setRangeOpen(false);
                        }}
                        className={`h-8 rounded-[10px] text-xs transition-all ${
                          active
                            ? 'bg-[var(--apple-blue)] font-semibold text-white'
                            : 'border border-[var(--apple-separator)] bg-[var(--apple-surface)]/70 font-medium text-[var(--apple-text)] hover:bg-[var(--apple-fill-tertiary)]'
                        }`}
                      >
                        {tr(p.en, p.fa)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[var(--apple-separator)] pt-3.5">
                <div className="mb-2 text-[11.5px] font-semibold text-[var(--apple-text-secondary)]">
                  {tr('Calendar Presets', 'بازه‌های تقویمی')}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CALENDAR_PERIODS.map((p) => {
                    const active = filters.period === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          onPeriodChange(p.id);
                          setRangeOpen(false);
                        }}
                        className={`h-8 rounded-[10px] px-2.5 text-xs transition-all ${
                          active
                            ? 'bg-[var(--apple-blue)] font-semibold text-white'
                            : 'border border-[var(--apple-separator)] bg-[var(--apple-surface)]/70 font-medium text-[var(--apple-text)] hover:bg-[var(--apple-fill-tertiary)]'
                        }`}
                      >
                        {tr(p.en, p.fa)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[var(--apple-separator)] pt-3.5">
                <div className="mb-2 text-[11.5px] font-semibold text-[var(--apple-text-secondary)]">
                  {tr('Custom Date Range', 'بازه تاریخی دلخواه')}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="block text-[11px] text-[var(--apple-text-muted)]">
                      {tr('From', 'از تاریخ')}
                    </span>
                    <input
                      type="date"
                      value={filters.customSince}
                      onChange={(e) => {
                        onCustomRangeChange(e.target.value, filters.customUntil);
                        if (e.target.value && filters.customUntil) {
                          onPeriodChange('custom');
                        }
                      }}
                      className="h-8 w-full rounded-[9px] border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-2 text-[11.5px] text-[var(--apple-text)] outline-none focus:border-[var(--apple-blue)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-[var(--apple-text-muted)]">
                      {tr('To', 'تا تاریخ')}
                    </span>
                    <input
                      type="date"
                      value={filters.customUntil}
                      onChange={(e) => {
                        onCustomRangeChange(filters.customSince, e.target.value);
                        if (filters.customSince && e.target.value) {
                          onPeriodChange('custom');
                        }
                      }}
                      className="h-8 w-full rounded-[9px] border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-2 text-[11.5px] text-[var(--apple-text)] outline-none focus:border-[var(--apple-blue)]"
                    />
                  </label>
                </div>
                {filters.customSince && filters.customUntil && (
                  <button
                    type="button"
                    onClick={() => {
                      onPeriodChange('custom');
                      setRangeOpen(false);
                    }}
                    className="m3-btn-filled mt-3 w-full !py-1.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{tr('Apply Custom Range', 'اعمال بازه دلخواه')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Liquid Glass Filter Inspector Trigger Capsule */}
      <div className="relative">
        <div className="apple-glass-pill inline-flex h-10 items-center rounded-full p-[3px]">
          <button
            type="button"
            aria-expanded={filterOpen}
            aria-haspopup="dialog"
            aria-label={tr('Open filters', 'باز کردن فیلترها')}
            onClick={() => {
              setFilterOpen((v) => !v);
              setRangeOpen(false);
            }}
            className={`inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-full px-3 text-xs transition-all duration-200 ${
              filterOpen || activeCount > 0 ? ACTIVE_PILL_CLS : INACTIVE_PILL_CLS
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span>{tr('Filters', 'فیلترها')}</span>
            {activeCount > 0 && (
              <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--apple-blue)] px-1 text-[10.5px] font-semibold text-white tabular-nums">
                {formatNum(activeCount, lang, latinDigits)}
              </span>
            )}
          </button>
        </div>

        {/* Floating Apple Liquid Glass Filter Inspector Popover */}
        {filterOpen && (
          <div
            role="dialog"
            aria-label={tr('Usage Filters', 'فیلترهای مصرف')}
            className="apple-glass-popover apple-popover-enter absolute start-0 top-[calc(100%+10px)] z-50 w-[min(92vw,576px)] overflow-hidden rounded-[24px]"
          >
            {/* Popover Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--apple-separator)] px-5 py-3.5">
              <div className="flex items-baseline gap-2.5">
                <h3 className="font-display text-[14.5px] font-semibold text-[var(--apple-text)]">
                  {tr('Filter Usage', 'فیلترهای مصرف')}
                </h3>
                <span className="text-xs tabular-nums text-[var(--apple-text-muted)]">
                  {formatNum(matchingCount, lang, latinDigits)}{' '}
                  {tr('matching', 'مورد منطبق')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label={tr('Close filters', 'بستن فیلترها')}
                className="m3-icon-btn h-7 w-7 bg-[var(--apple-fill-quaternary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Popover Scrollable Body — Clean Grouped Apple HIG Inset Sections */}
            <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4">
              {/* Section 1: Scope & Identity */}
              <div className="space-y-2">
                <div className="text-[11.5px] font-semibold text-[var(--apple-text-secondary)]">
                  {tr('Scope & Identity', 'دامنه و هویت')}
                </div>
                <div className="grid grid-cols-1 gap-3 rounded-[16px] border border-[var(--apple-separator)] bg-[var(--apple-surface-secondary)]/55 p-3.5 sm:grid-cols-2">
                  {isManagerOrAdmin && (
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('User', 'کاربر')}
                      </span>
                      <select
                        value={filters.userFilter}
                        onChange={(e) => onUserChange(e.target.value)}
                        aria-label={tr('Filter by user', 'فیلتر بر اساس کاربر')}
                        className={SELECT_CLS}
                      >
                        <option value="all">{tr('All Users', 'همه کاربران')}</option>
                        {db.users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {loc(u.name)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {isManagerOrAdmin && (
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('Group', 'گروه')}
                      </span>
                      <select
                        value={filters.groupFilter}
                        onChange={(e) => onGroupChange(e.target.value)}
                        aria-label={tr('Filter by group', 'فیلتر بر اساس گروه')}
                        className={SELECT_CLS}
                      >
                        <option value="all">{tr('All Groups', 'همه گروه‌ها')}</option>
                        {db.groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {loc(g.name)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="space-y-1">
                    <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                      {tr('API Key', 'کلید API')}
                    </span>
                    <select
                      data-testid="usage-key-filter"
                      value={filters.keyFilter}
                      onChange={(e) => onKeyChange(e.target.value)}
                      aria-label={tr('Filter by API key', 'فیلتر بر اساس کلید API')}
                      className={SELECT_CLS}
                    >
                      <option value="all">
                        {isManagerOrAdmin
                          ? tr('All API Keys', 'همه کلیدهای API')
                          : tr('All My Keys', 'همه کلیدهای من')}
                      </option>
                      {filterableKeys.map((k) => {
                        const owner = isManagerOrAdmin
                          ? db.users.find((u) => u.id === k.user)
                          : null;
                        const suffix = k.secret.slice(-4);
                        const statusTag = !k.active ? ` (${tr('Revoked', 'لغوشده')})` : '';
                        return (
                          <option key={k.id} value={k.id}>
                            {owner ? `${loc(owner.name)} · ` : ''}
                            {k.name} (••••{suffix})
                            {statusTag}
                          </option>
                        );
                      })}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                      {tr('Rule', 'قانون')}
                    </span>
                    <select
                      value={filters.roleFilter}
                      onChange={(e) => onRoleChange(e.target.value)}
                      aria-label={tr('Filter by rule', 'فیلتر بر اساس قانون')}
                      className={SELECT_CLS}
                    >
                      <option value="all">
                        {isManagerOrAdmin
                          ? tr('All Rules', 'همه قوانین')
                          : tr('All My Rules', 'همه قوانین من')}
                      </option>
                      {filterableRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {loc(r.name)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                      {tr('Model', 'مدل')}
                    </span>
                    <select
                      value={filters.modelFilter}
                      onChange={(e) => onModelChange(e.target.value)}
                      aria-label={tr('Filter by model', 'فیلتر بر اساس مدل')}
                      className={`${SELECT_CLS} font-mono`}
                    >
                      <option value="all">{tr('All Models', 'همه مدل‌ها')}</option>
                      {allModels.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>

                  {isManagerOrAdmin && (
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('Source', 'منبع')}
                      </span>
                      <select
                        value={filters.sourceFilter}
                        onChange={(e) => onSourceChange(e.target.value)}
                        aria-label={tr('Filter by source', 'فیلتر بر اساس منبع')}
                        className={SELECT_CLS}
                      >
                        <option value="all">{tr('All Sources', 'همه منابع')}</option>
                        {db.sources.map((s) => (
                          <option key={s.id} value={s.id}>
                            {loc(s.name)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              </div>

              {/* Section 2: Request & Diagnostics (Apple Segmented Controls + Inputs) */}
              <div className="space-y-2">
                <div className="text-[11.5px] font-semibold text-[var(--apple-text-secondary)]">
                  {tr('Request & Diagnostics', 'درخواست و عیب‌یابی')}
                </div>
                <div className="space-y-3 rounded-[16px] border border-[var(--apple-separator)] bg-[var(--apple-surface-secondary)]/55 p-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('Billing Mode', 'حالت محاسبه')}
                      </span>
                      <MiniSegment
                        ariaLabel={tr('Billing Mode', 'حالت محاسبه')}
                        value={filters.billingModeFilter}
                        onChange={onBillingModeChange}
                        options={[
                          { id: 'all', label: tr('All', 'همه') },
                          { id: 'cloud', label: tr('Cloud $', 'ابری') },
                          { id: 'local', label: tr('Local', 'محلی') },
                        ]}
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('HTTP Status', 'وضعیت HTTP')}
                      </span>
                      <MiniSegment
                        ariaLabel={tr('HTTP Status', 'وضعیت HTTP')}
                        value={filters.statusFilter}
                        onChange={onStatusChange}
                        options={[
                          { id: 'all', label: tr('All', 'همه') },
                          { id: '200', label: '200' },
                          { id: '429', label: '429' },
                          { id: '503', label: '503' },
                        ]}
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('Delivery', 'نحوه ارسال')}
                      </span>
                      <MiniSegment
                        ariaLabel={tr('Delivery', 'نحوه ارسال')}
                        value={filters.reqTypeFilter}
                        onChange={onReqTypeChange}
                        options={[
                          { id: 'all', label: tr('All', 'همه') },
                          { id: 'stream', label: 'Stream' },
                          { id: 'sync', label: 'Sync' },
                        ]}
                      />
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('Request Kind', 'ماهیت درخواست')}
                      </span>
                      <MiniSegment
                        ariaLabel={tr('Request Kind', 'ماهیت درخواست')}
                        value={filters.reqKindFilter}
                        onChange={onReqKindChange}
                        options={[
                          { id: 'all', label: tr('All', 'همه') },
                          { id: 'inference', label: 'Infer' },
                          { id: 'compaction', label: 'Compact' },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 border-t border-[var(--apple-separator)] pt-3 sm:grid-cols-2">
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('Client IP', 'آی‌پی کلاینت')}
                      </span>
                      <input
                        type="text"
                        dir="ltr"
                        value={filters.ipQuery}
                        onChange={(e) => onIpQueryChange(e.target.value)}
                        placeholder={tr('e.g. 10.24.0.', 'مثلاً 10.24.0.')}
                        className={INPUT_CLS}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="block text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('Min Latency (ms)', 'حداقل تأخیر (ms)')}
                      </span>
                      <input
                        type="number"
                        dir="ltr"
                        min={0}
                        value={filters.minLatency}
                        onChange={(e) => onMinLatencyChange(e.target.value)}
                        placeholder={tr('e.g. 1200', 'مثلاً 1200')}
                        className={INPUT_CLS}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Popover Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-[var(--apple-separator)] bg-[var(--apple-surface-secondary)]/50 px-5 py-3">
              <button
                type="button"
                disabled={activeCount === 0}
                onClick={onResetAll}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-[var(--apple-blue)] transition-opacity hover:bg-[var(--apple-blue-tint)] disabled:pointer-events-none disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{tr('Reset All', 'بازنشانی همه')}</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="m3-btn-filled !px-4 !py-1.5 text-xs"
              >
                {tr('Done', 'انجام شد')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const ActiveUsageFiltersBar: React.FC<{
  filters: UsageFilterState;
  isManagerOrAdmin: boolean;
  onClearField: (id: string) => void;
  onResetAll: () => void;
}> = ({ filters, isManagerOrAdmin, onClearField, onResetAll }) => {
  const { db, tr, loc } = useWorkspace();
  const chips = getActiveUsageFilters(filters, db, isManagerOrAdmin, tr, loc);
  if (chips.length === 0) return null;

  return (
    <div className="apple-popover-enter flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => (
        <span
          key={chip.id}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] ps-3 pe-1.5 py-1 text-xs"
        >
          <span className="text-[var(--apple-text-muted)]">{chip.category}:</span>
          <span className="font-medium text-[var(--apple-text)]">{chip.value}</span>
          <button
            type="button"
            onClick={() => onClearField(chip.id)}
            aria-label={tr(`Remove ${chip.category} filter`, `حذف فیلتر ${chip.category}`)}
            className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full text-[var(--apple-text-muted)] transition-colors hover:bg-[var(--apple-fill-tertiary)] hover:text-[var(--apple-text)]"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={onResetAll}
          className="rounded-full px-2.5 py-1 text-xs font-medium text-[var(--apple-blue)] transition-colors hover:bg-[var(--apple-blue-tint)]"
        >
          {tr('Clear all', 'حذف همه')}
        </button>
      )}
    </div>
  );
};
