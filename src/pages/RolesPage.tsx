'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EmptyState, PageHeader, Switch } from '@ds/index.ts';
import { createPortal } from 'react-dom';
import {
  AlertTriangle, ChevronDown, ChevronUp, Cloud, Columns3, Cpu, Layers, Pencil, Plus, Search, SlidersHorizontal, Trash2, X, } from 'lucide-react';
import { isNode, useNow } from '@shared/index.ts';
import { useWorkspace } from '@features/workspace';
import {
  computeTotals, formatRoleScheduleSummary, formatScheduleConditionSummary, getEffectiveScheduleConditions, getRoleModels, getRoleStats, moveRolePriority, roleHasCloudModels, roleHasLocalModels, sortRolesByPriority, } from '@features/workspace';
import { DAY } from '@features/workspace';
import { formatCompact, formatIsoDateShort, formatNum, formatUsd } from '@features/workspace';
import type { AccessRole, AccessRoleType } from '@features/workspace';
import {
  ConfirmModal } from '@features/workspace';
import { RoleScheduleBadge } from '@features/workspace';
import { RuleModelsCell } from '@features/workspace';
import { TablePagination, usePagination } from '@features/workspace';

type OptionalRuleColumn = 'members' | 'usage' | 'rate' | 'schedule';

export const RolesPage: React.FC = () => {
  const {
    db,
    updateDb,
    navigate,
    addAudit,
    showToast,
    lang,
    latinDigits,
    tr,
    loc,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [colMenuPos, setColMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [extraCols, setExtraCols] = useState<OptionalRuleColumn[]>([]);
  const colTriggerRef = useRef<HTMLButtonElement | null>(null);
  const colMenuRef = useRef<HTMLDivElement | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | AccessRoleType>('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [deleteTarget, setDeleteTarget] = useState<AccessRole | null>(null);

  useLayoutEffect(() => {
    if (!colMenuOpen || !colTriggerRef.current) return;
    const updatePosition = () => {
      if (!colTriggerRef.current) return;
      const rect = colTriggerRef.current.getBoundingClientRect();
      const menuWidth = 216;
      const clampedLeft = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
      setColMenuPos({ top: rect.bottom + 10, left: clampedLeft });
    };
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [colMenuOpen]);

  useEffect(() => {
    if (!colMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target;
      if (isNode(target) && (colMenuRef.current?.contains(target) || colTriggerRef.current?.contains(target))) {
        return;
      }
      setColMenuOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setColMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [colMenuOpen]);

  const optionalColumnDefs: Array<{ id: OptionalRuleColumn; label: string }> = [
    { id: 'members', label: tr('Members', 'اعضا') },
    { id: 'usage', label: tr("Today's Usage", 'مصرف امروز') },
    { id: 'rate', label: tr('Rate & Tiers', 'سقف نرخ و اولویت') },
    { id: 'schedule', label: tr('Schedule Window', 'بازه زمان‌بندی') },
  ];

  const toggleExtraCol = (col: OptionalRuleColumn) =>
    setExtraCols((prev) => (prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]));

  const now = useNow();

  const orderedRoles = useMemo(() => sortRolesByPriority(db.roles), [db.roles]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderedRoles.filter((r) => {
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (sourceFilter !== 'all' && !r.sources.includes(sourceFilter)) return false;
      if (statusFilter === 'active' && !r.active) return false;
      if (statusFilter === 'paused' && r.active) return false;
      if (!q) return true;
      const nameStr = Array.isArray(r.name) ? r.name.join(' ').toLowerCase() : r.name.toLowerCase();
      const models = getRoleModels(db, r).join(' ').toLowerCase();
      return nameStr.includes(q) || models.includes(q) || r.notes.toLowerCase().includes(q);
    });
  }, [db, orderedRoles, search, typeFilter, sourceFilter, statusFilter]);

  const rolesPagination = usePagination(filteredRoles);

  const handleMovePriority = (role: AccessRole, direction: 'up' | 'down') => {
    updateDb((prev) => ({
      ...prev,
      roles: moveRolePriority(prev.roles, role.id, direction),
    }));
    addAudit('rule.priority_order', [
      `Moved rule "${loc(role.name)}" ${direction} in global rule priority`,
      `تغییر اولویت قانون «${loc(role.name)}» (${direction === 'up' ? 'بالاتر' : 'پایین‌تر'})`,
    ]);
    showToast(tr('Rule priority updated', 'اولویت قانون به‌روزرسانی شد'));
  };

  const toggleRoleActive = (role: AccessRole, next: boolean) => {
    const prevVal = role.active;
    updateDb((prev) => ({
      ...prev,
      roles: prev.roles.map((r) => (r.id === role.id ? { ...r, active: next } : r)),
    }));
    addAudit(next ? 'rule.enable' : 'rule.pause', [
      `${next ? 'Activated' : 'Paused'} rule "${loc(role.name)}"`,
      `${next ? 'فعال‌سازی' : 'توقف'} قانون «${loc(role.name)}»`,
    ]);
    showToast(
      next
        ? tr(`Rule "${loc(role.name)}" enabled`, `قانون «${loc(role.name)}» فعال شد`)
        : tr(`Rule "${loc(role.name)}" paused`, `قانون «${loc(role.name)}» متوقف شد`),
      {
        undo: () =>
          updateDb((prev) => ({
            ...prev,
            roles: prev.roles.map((r) => (r.id === role.id ? { ...r, active: prevVal } : r)),
          })),
      }
    );
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    updateDb((prev) => ({
      ...prev,
      roles: prev.roles.filter((r) => r.id !== deleteTarget.id),
      memberships: prev.memberships.filter((m) => m.roleId !== deleteTarget.id),
      keys: prev.keys.map((k) => (k.roleId === deleteTarget.id ? { ...k, active: false } : k)),
    }));
    addAudit(
      'rule.delete',
      [`Deleted rule "${loc(deleteTarget.name)}"`, `حذف قانون «${loc(deleteTarget.name)}»`],
      { method: 'DELETE' }
    );
    showToast(tr('Rule deleted', 'قانون حذف شد'));
    setDeleteTarget(null);
  };

  const totalOnlineInRoles = useMemo(() => {
    const ids = new Set<string>();
    for (const m of db.memberships) {
      const u = db.users.find((x) => x.id === m.user);
      if (u?.active && u.online && m.expires > now) ids.add(u.id);
    }
    return ids.size;
  }, [db.memberships, db.users, now]);

  const activeFilterCount =
    (typeFilter !== 'all' ? 1 : 0) +
    (sourceFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0);

  return (
    <div className="space-y-4 apple-stagger">
      <PageHeader
        title={tr('Rules', 'قوانین دسترسی')}
        subtitle={tr(
          `${formatNum(db.roles.length, lang, latinDigits)} rules ordered by priority · ${formatNum(
            totalOnlineInRoles,
            lang,
            latinDigits
          )} assigned users online`,
          `${formatNum(db.roles.length, lang, latinDigits)} قانون مرتب‌شده بر اساس اولویت · ${formatNum(
            totalOnlineInRoles,
            lang,
            latinDigits
          )} کاربر متصل`
        )}
        toolbar={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('role-wizard')}
              className="m3-btn-filled h-10 px-4.5 text-[13px] font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>{tr('New Rule', 'ساخت قانون جدید')}</span>
            </button>

            <div className="apple-glass-pill inline-flex h-10 items-center gap-0.5 rounded-full p-1">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label={tr('Search rules', 'جستجوی قوانین')}
                aria-pressed={searchOpen || Boolean(search)}
                title={tr('Search rules', 'جستجوی قوانین')}
                className={`apple-toolbar-btn h-8 w-8 ${
                  searchOpen || search ? 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text)]' : ''
                }`}
              >
                <Search className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-label={tr('Filter rules', 'فیلتر قوانین')}
                aria-pressed={filtersOpen || activeFilterCount > 0}
                title={tr('Filters', 'فیلترها')}
                className={`apple-toolbar-btn relative h-8 w-8 ${
                  filtersOpen || activeFilterCount > 0
                    ? 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text)]'
                    : ''
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {activeFilterCount > 0 && (
                  <span className="absolute top-1 end-1 h-1.5 w-1.5 rounded-full bg-[var(--apple-blue)]" />
                )}
              </button>

              <button
                ref={colTriggerRef}
                type="button"
                onClick={() => setColMenuOpen((v) => !v)}
                aria-label={tr('Columns', 'ستون‌ها')}
                aria-pressed={colMenuOpen}
                aria-expanded={colMenuOpen}
                title={tr('Columns', 'ستون‌ها')}
                className={`apple-toolbar-btn relative h-8 w-8 ${
                  colMenuOpen || extraCols.length > 0
                    ? 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text)]'
                    : ''
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" />
                {extraCols.length > 0 && (
                  <span className="absolute top-1 end-1 h-1.5 w-1.5 rounded-full bg-[var(--apple-blue)]" />
                )}
              </button>
            </div>

            {colMenuOpen &&
              typeof document !== 'undefined' &&
              createPortal(
                <div
                  ref={colMenuRef}
                  role="menu"
                  style={{
                    position: 'fixed',
                    top: colMenuPos.top,
                    left: colMenuPos.left,
                  }}
                  className="apple-glass-popover apple-popover-enter z-50 w-54 rounded-[16px] p-2"
                >
                  <div className="px-2.5 py-1 text-[11px] font-medium text-[var(--apple-text-muted)]">
                    {tr('Optional Columns', 'ستون‌های اختیاری')}
                  </div>
                  {optionalColumnDefs.map((col) => (
                    <label
                      key={col.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--apple-text)] hover:bg-[var(--apple-fill-quaternary)]"
                    >
                      <input
                        type="checkbox"
                        checked={extraCols.includes(col.id)}
                        onChange={() => toggleExtraCol(col.id)}
                        className="accent-[var(--apple-blue)]"
                      />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>,
                document.body
              )}

            {(searchOpen || search) && (
              <div className="apple-popover-enter relative w-64 sm:w-72">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--apple-text-muted)]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tr(
                    'Search rule name or model…',
                    'جستجوی نام قانون یا مدل…'
                  )}
                  className="h-10 w-full rounded-full border border-[var(--apple-separator-strong)] bg-[var(--apple-surface)] py-2 ps-9 pe-8 text-xs outline-none focus:border-[var(--apple-blue)]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label={tr('Clear search', 'پاک کردن جستجو')}
                    className="m3-icon-btn absolute end-1.5 top-1/2 h-7 w-7 -translate-y-1/2"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        }
      />

      {/* Collapsible Minimal Filter Strip */}
      {(filtersOpen || activeFilterCount > 0) && (
        <div className="apple-popover-enter flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'all' || v === 'internet' || v === 'local' || v === 'mixed') {
                setTypeFilter(v);
              }
            }}
            aria-label={tr('Filter by rule type', 'فیلتر نوع قانون')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs font-medium outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All Types', 'همه نوع‌ها')}</option>
            <option value="internet">{tr('Cloud Only', 'فقط ابری')}</option>
            <option value="local">{tr('Local Only', 'فقط محلی')}</option>
            <option value="mixed">{tr('Cloud + Local', 'ترکیبی (ابری + محلی)')}</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label={tr('Filter by model source', 'فیلتر منبع مدل')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs font-medium outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All Model Sources', 'همه منابع مدل')}</option>
            {db.sources.map((s) => (
              <option key={s.id} value={s.id}>
                {loc(s.name)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              const v = e.target.value;
              if (v === 'all' || v === 'active' || v === 'paused') {
                setStatusFilter(v);
              }
            }}
            aria-label={tr('Filter by status', 'فیلتر وضعیت')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs font-medium outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All Statuses', 'همه وضعیت‌ها')}</option>
            <option value="active">{tr('Active', 'فعال')}</option>
            <option value="paused">{tr('Paused', 'متوقف')}</option>
          </select>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                setSourceFilter('all');
                setStatusFilter('all');
              }}
              className="apple-toolbar-btn h-9 px-3 text-xs text-[var(--apple-blue)]"
            >
              {tr('Reset', 'بازنشانی')}
            </button>
          )}
        </div>
      )}

      {/* Minimal Rules Table (Series B) */}
      <div className="apple-minimal-table">
        {filteredRoles.length === 0 ? (
          <EmptyState
            title={tr('No rules match your filters', 'قانونی با این فیلترها پیدا نشد')}
            action={
              <button
                type="button"
                onClick={() => navigate('role-wizard')}
                className="m3-btn-filled text-xs"
              >
                {tr('Create your first rule', 'ساخت اولین قانون')}
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr>
                  <th className="w-[62px] ps-4 pe-1 text-start">#</th>
                  <th className="px-3 text-start">{tr('Rule', 'قانون')}</th>
                  <th className="px-3 text-start">{tr('Models', 'مدل‌ها')}</th>
                  <th className="px-3 text-start">{tr('Limits', 'سقف مصرف')}</th>
                  <th className="px-3 text-start">{tr('Status', 'وضعیت')}</th>
                  {extraCols.includes('schedule') && (
                    <th className="px-3 text-start">{tr('Schedule', 'زمان‌بندی')}</th>
                  )}
                  {extraCols.includes('rate') && (
                    <th className="px-3 text-start">{tr('Rate & Tiers', 'نرخ و اولویت')}</th>
                  )}
                  {extraCols.includes('members') && (
                    <th className="px-3 text-start">{tr('Members', 'اعضا')}</th>
                  )}
                  {extraCols.includes('usage') && (
                    <th className="px-3 text-end">{tr('Today', 'امروز')}</th>
                  )}
                  <th className="ps-2 pe-4 text-end">{tr('Actions', 'عملیات')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--apple-separator)]">
                {rolesPagination.items.map((role) => {
                  const globalIdx = orderedRoles.findIndex((r) => r.id === role.id);
                  const isFirst = globalIdx === 0;
                  const isLast = globalIdx === orderedRoles.length - 1;
                  const stats = getRoleStats(db, role, now);
                  const models = getRoleModels(db, role);
                  const hasCloud = roleHasCloudModels(db, role);
                  const hasLocal = roleHasLocalModels(db, role);
                  const todayTotals = extraCols.includes('usage')
                    ? computeTotals(
                        db.usage.filter((u) => u.roleId === role.id && u.time >= now - DAY)
                      )
                    : null;
                  const groupNames = stats.groupIds
                    .map((gid) => loc(db.groups.find((g) => g.id === gid)?.name))
                    .filter(Boolean);
                  const hasTiers = Boolean(
                    role.memberPriorityTiers && Object.keys(role.memberPriorityTiers).length > 0
                  );
                  const scheduleConditions = role.schedule
                    ? getEffectiveScheduleConditions(role.schedule)
                    : [];
                  const firstScheduleCondition = scheduleConditions[0];
                  const compactScheduleLabel = !role.schedule
                    ? tr('24/7 · Unlimited', '۲۴/۷ · نامحدود')
                    : role.schedule.repeatEnabled && firstScheduleCondition
                    ? `${formatScheduleConditionSummary(firstScheduleCondition, lang)}${
                        scheduleConditions.length > 1 ? ` (+${scheduleConditions.length - 1})` : ''
                      }`
                    : role.schedule.unlimited
                    ? tr('24/7 · Unlimited', '۲۴/۷ · نامحدود')
                    : `${formatIsoDateShort(
                        role.schedule.startDate,
                        lang,
                        latinDigits
                      )} – ${formatIsoDateShort(role.schedule.endDate, lang, latinDigits)}`;

                  const TypeIcon =
                    role.type === 'mixed' ? Layers : role.type === 'local' ? Cpu : Cloud;
                  const pausedTone = !role.active
                    ? 'opacity-60 transition-opacity duration-150 group-hover:opacity-100'
                    : '';

                  return (
                    <tr
                      key={role.id}
                      data-testid={`rule-row-${role.id}`}
                      onClick={() => navigate('role-detail', role.id)}
                      className="group cursor-pointer transition-colors hover:bg-[var(--apple-row-hover)]"
                    >
                      {/* Rule Priority Rank + Hover-Revealed Up/Down Reorder Controls */}
                      <td
                        className="w-[62px] ps-4 pe-1 py-3.5 align-middle whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-0.5">
                          <span
                            className={`inline-flex min-w-[24px] items-center justify-center rounded-md px-1 py-0.5 font-mono text-[12px] tabular-nums ${
                              isFirst
                                ? 'bg-[var(--apple-blue-tint)] font-semibold text-[var(--apple-blue)]'
                                : 'font-medium text-[var(--apple-text-muted)]'
                            }`}
                          >
                            {formatNum(globalIdx + 1, lang, latinDigits)}
                          </span>
                          <div
                            data-testid={`priority-controls-${role.id}`}
                            className="pointer-events-none flex flex-col opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100"
                          >
                            <button
                              type="button"
                              disabled={isFirst}
                              onClick={() => handleMovePriority(role, 'up')}
                              aria-label={tr(
                                `Raise priority of ${loc(role.name)}`,
                                `افزایش اولویت ${loc(role.name)}`
                              )}
                              title={tr('Move up', 'انتقال به بالا')}
                              className="flex h-[17px] w-[18px] items-center justify-center rounded text-[var(--apple-text-secondary)] transition-colors hover:bg-[var(--apple-fill-tertiary)] hover:text-[var(--apple-blue)] disabled:cursor-not-allowed disabled:opacity-25"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isLast}
                              onClick={() => handleMovePriority(role, 'down')}
                              aria-label={tr(
                                `Lower priority of ${loc(role.name)}`,
                                `کاهش اولویت ${loc(role.name)}`
                              )}
                              title={tr('Move down', 'انتقال به پایین')}
                              className="flex h-[17px] w-[18px] items-center justify-center rounded text-[var(--apple-text-secondary)] transition-colors hover:bg-[var(--apple-fill-tertiary)] hover:text-[var(--apple-blue)] disabled:cursor-not-allowed disabled:opacity-25"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Rule Identity: Clean Name + Quiet Type Subtitle (+ Warning only if triggered) */}
                      <td className={`px-3 py-3.5 align-middle ${pausedTone}`}>
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--apple-fill-quaternary)] text-[var(--apple-blue)]">
                            <TypeIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="whitespace-nowrap text-[13px] font-semibold text-[var(--apple-text)]">
                              {loc(role.name)}
                            </div>
                            <div className="flex items-center gap-1.5 whitespace-nowrap text-[11.5px] text-[var(--apple-text-muted)]">
                              <span>
                                {role.type === 'mixed'
                                  ? tr('Cloud + Local', 'ابری + محلی')
                                  : role.type === 'local'
                                  ? tr('Local Model', 'مدل محلی')
                                  : tr('Cloud API', 'سرویس ابری')}
                              </span>
                              {stats.warnings.map((w, i) => (
                                <React.Fragment key={i}>
                                  <span aria-hidden="true" className="opacity-50">
                                    ·
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 font-medium ${
                                      w.tone === 'red'
                                        ? 'text-[var(--apple-red)]'
                                        : 'text-[var(--apple-orange)]'
                                    }`}
                                  >
                                    <AlertTriangle className="h-3 w-3 shrink-0" />
                                    {lang === 'fa' ? w.fa : w.en}
                                  </span>
                                </React.Fragment>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Models Included (Condensed Single-Line Lead Model + Interactive +N Glass Popover) */}
                      <td className={`max-w-[230px] px-3 py-3.5 align-middle ${pausedTone}`}>
                        <RuleModelsCell
                          condensed
                          models={models}
                          patterns={role.patterns}
                          ruleName={loc(role.name)}
                        />
                      </td>

                      {/* Limits (Single Clean Primary Cap Value) */}
                      <td className={`px-3 py-3.5 align-middle whitespace-nowrap ${pausedTone}`}>
                        {hasCloud && hasLocal ? (
                          <div className="font-mono text-[12.5px] font-medium tabular-nums text-[var(--apple-text)]">
                            <span className="ltr-isolate">
                              {role.daily
                                ? `${formatUsd(role.daily, lang, latinDigits, 0)}${tr('/d', '/روز')}`
                                : tr('No cap', 'نامحدود')}
                            </span>
                            <span aria-hidden="true" className="mx-1.5 text-[var(--apple-text-muted)]">
                              ·
                            </span>
                            <span className="text-[var(--apple-green)]">
                              {role.localLimits?.tokensPerDay
                                ? `${formatCompact(
                                    role.localLimits.tokensPerDay,
                                    lang,
                                    latinDigits
                                  )}${tr('/d', '/روز')}`
                                : tr('Unlimited', 'نامحدود')}
                            </span>
                          </div>
                        ) : hasCloud ? (
                          <div className="font-mono text-[12.5px] font-medium tabular-nums text-[var(--apple-text)]">
                            <span className="ltr-isolate">
                              {role.daily
                                ? formatUsd(role.daily, lang, latinDigits, 0)
                                : tr('No cap', 'نامحدود')}
                            </span>
                            {role.daily ? <span>{tr('/d', '/روز')}</span> : null}
                            {role.monthly ? (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="mx-1.5 text-[var(--apple-text-muted)]"
                                >
                                  ·
                                </span>
                                <span className="text-[var(--apple-text-secondary)] ltr-isolate">
                                  {formatUsd(role.monthly, lang, latinDigits, 0)}
                                  {tr('/mo', '/ماه')}
                                </span>
                              </>
                            ) : null}
                          </div>
                        ) : (
                          <div className="font-mono text-[12.5px] font-medium tabular-nums text-[var(--apple-green)]">
                            {role.localLimits?.tokensPerDay ? (
                              <>
                                {formatCompact(role.localLimits.tokensPerDay, lang, latinDigits)}
                                {tr(' tok/d', ' توکن/روز')}
                              </>
                            ) : (
                              tr('Unlimited', 'نامحدود')
                            )}
                          </div>
                        )}
                      </td>

                      {/* Status (Single Clean Unboxed Semantic Status; Full Schedule on Hover) */}
                      <td className={`px-3 py-3.5 align-middle whitespace-nowrap ${pausedTone}`}>
                        <RoleScheduleBadge
                          schedule={role.schedule}
                          roleActive={role.active}
                          variant="status"
                        />
                      </td>

                      {/* Optional Column: Schedule Window */}
                      {extraCols.includes('schedule') && (
                        <td
                          className={`max-w-[200px] px-3 py-3.5 align-middle text-[12px] text-[var(--apple-text-secondary)] tabular-nums ${pausedTone}`}
                          title={formatRoleScheduleSummary(role.schedule, lang, latinDigits)}
                        >
                          <span className="block truncate">{compactScheduleLabel}</span>
                        </td>
                      )}

                      {/* Optional Column: Rate & Tiers */}
                      {extraCols.includes('rate') && (
                        <td
                          className={`px-3 py-3.5 align-middle whitespace-nowrap font-mono text-[12px] tabular-nums text-[var(--apple-text-secondary)] ${pausedTone}`}
                        >
                          <span>{formatNum(role.rpm, lang, latinDigits)} RPM</span>
                          {hasTiers && (
                            <>
                              <span aria-hidden="true" className="mx-1.5 text-[var(--apple-text-muted)]">
                                ·
                              </span>
                              <span className="font-sans text-[11.5px] text-[var(--apple-text-muted)]">
                                {tr('Tiered', 'سطح‌بندی‌شده')}
                              </span>
                            </>
                          )}
                        </td>
                      )}

                      {/* Optional Column: Members */}
                      {extraCols.includes('members') && (
                        <td
                          className={`px-3 py-3.5 align-middle whitespace-nowrap ${pausedTone}`}
                          title={groupNames.join(', ')}
                        >
                          <div className="flex items-center gap-1.5 text-[12px] tabular-nums">
                            <span className="font-mono font-semibold text-[var(--apple-text)]">
                              {formatNum(stats.assignedUsersCount, lang, latinDigits)}
                            </span>
                            <span className="text-[var(--apple-text-secondary)]">
                              {tr('users', 'کاربر')}
                            </span>
                            <span className="text-[var(--apple-text-muted)]/60" aria-hidden="true">
                              ·
                            </span>
                            <span
                              className={`font-mono text-[11.5px] font-medium ${
                                stats.onlineUsersCount > 0
                                  ? 'text-[var(--apple-green)]'
                                  : 'text-[var(--apple-text-muted)]'
                              }`}
                            >
                              {formatNum(stats.onlineUsersCount, lang, latinDigits)}{' '}
                              {tr('online', 'آنلاین')}
                            </span>
                          </div>
                        </td>
                      )}

                      {/* Optional Column: Today's Usage */}
                      {extraCols.includes('usage') && todayTotals && (
                        <td
                          className={`px-3 py-3.5 text-end align-middle whitespace-nowrap font-mono text-[12px] tabular-nums ${pausedTone}`}
                        >
                          {hasCloud ? (
                            <span className="font-semibold text-[var(--apple-text)] ltr-isolate">
                              {formatUsd(todayTotals.cost, lang, latinDigits)}
                            </span>
                          ) : (
                            <span className="font-semibold text-[var(--apple-text)]">
                              {formatCompact(todayTotals.tokens, lang, latinDigits)}{' '}
                              {tr('tok', 'توکن')}
                            </span>
                          )}
                        </td>
                      )}

                      {/* Status Toggle & Minimal Icon Actions (Matches Models Page) */}
                      <td
                        className="ps-2 pe-4 py-3.5 text-end align-middle whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-5">
                          <Switch
                            size="sm"
                            checked={role.active}
                            ariaLabel={tr(
                              `Toggle ${loc(role.name)}`,
                              `تغییر وضعیت ${loc(role.name)}`
                            )}
                            onChange={(next) => toggleRoleActive(role, next)}
                          />
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => navigate('role-wizard', role.id)}
                              aria-label={tr(`Edit ${loc(role.name)}`, `ویرایش ${loc(role.name)}`)}
                              title={tr('Edit', 'ویرایش')}
                              className="m3-icon-btn h-7 w-7"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(role)}
                              aria-label={tr(`Delete ${loc(role.name)}`, `حذف ${loc(role.name)}`)}
                              title={tr('Delete', 'حذف')}
                              className="m3-icon-btn h-7 w-7 text-[var(--apple-text-muted)] hover:!bg-[var(--apple-red-tint)] hover:!text-[var(--apple-red)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <TablePagination
          page={rolesPagination.page}
          totalPages={rolesPagination.totalPages}
          totalItems={rolesPagination.totalItems}
          startIndex={rolesPagination.startIndex}
          endIndex={rolesPagination.endIndex}
          pageSize={rolesPagination.pageSize}
          onPageChange={rolesPagination.setPage}
        />
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={tr(
          `Delete rule "${loc(deleteTarget?.name)}"?`,
          `حذف قانون «${loc(deleteTarget?.name)}»؟`
        )}
        impact={tr(
          'All memberships and personal API keys bound to this rule will stop working immediately.',
          'تمامی عضویت‌ها و کلیدهای شخصی API متصل به این قانون فوراً متوقف خواهند شد.'
        )}
        description={tr(
          'Historical usage records remain preserved.',
          'سوابق مصرف گذشته حفظ خواهند شد.'
        )}
        confirmLabel={tr('Delete rule', 'حذف قانون')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
