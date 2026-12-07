'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState, PageHeader } from '@ds/index.ts';
import { Download, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useWorkspace } from '@features/workspace';
import { buildAuditCsv } from '@features/workspace';
import { formatDate, formatNum } from '@features/workspace';
import type { AuditEvent } from '@features/workspace';
import {
  ConfirmModal, Drawer } from '@features/workspace';
import { TablePagination, usePagination } from '@features/workspace';

export const AuditPage: React.FC = () => {
  const { db, updateDb, isAdmin, downloadFile, showToast, lang, latinDigits, tr, loc } = useWorkspace();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [methodFilter, setMethodFilter] = useState<'all' | AuditEvent['method']>('all');
  const [authFilter, setAuthFilter] = useState<'all' | AuditEvent['auth']>('all');
  const [resultFilter, setResultFilter] = useState<'all' | AuditEvent['result']>('all');
  const [inspectEvent, setInspectEvent] = useState<AuditEvent | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.audit.filter((e) => {
      if (methodFilter !== 'all' && e.method !== methodFilter) return false;
      if (authFilter !== 'all' && e.auth !== authFilter) return false;
      if (resultFilter !== 'all' && e.result !== resultFilter) return false;
      if (!q) return true;
      const sum = Array.isArray(e.summary) ? e.summary.join(' ').toLowerCase() : e.summary.toLowerCase();
      return (
        e.email.toLowerCase().includes(q) ||
        e.action.toLowerCase().includes(q) ||
        e.ip.toLowerCase().includes(q) ||
        sum.includes(q)
      );
    });
  }, [db.audit, query, methodFilter, authFilter, resultFilter]);

  const auditPager = usePagination(filtered);

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`activity-log-${stamp}.csv`, buildAuditCsv(filtered, lang), 'text/csv;charset=utf-8');
    showToast(tr(`Exported ${filtered.length} activity events`, `${formatNum(filtered.length, lang, latinDigits)} رویداد ذخیره شد`));
  };

  const activeFilterCount =
    (methodFilter !== 'all' ? 1 : 0) +
    (authFilter !== 'all' ? 1 : 0) +
    (resultFilter !== 'all' ? 1 : 0);

  return (
    <div className="space-y-4 apple-stagger">
      <PageHeader
        title={tr('Activity Log', 'گزارش فعالیت‌ها')}
        subtitle={tr(
          'Complete activity trail of sign-ins, rule changes, access revocations, and configuration edits.',
          'تاریخچهٔ کامل ورودها، تغییر قوانین، لغو دسترسی‌ها و ویرایش تنظیمات.'
        )}
        toolbar={
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="apple-glass-pill inline-flex h-10 items-center gap-0.5 rounded-full p-1">
                <button
                  type="button"
                  onClick={() => setSearchOpen((v) => !v)}
                  aria-label={tr('Search activity log', 'جستجو در گزارش')}
                  aria-pressed={searchOpen || Boolean(query)}
                  title={tr('Search', 'جستجو')}
                  className={`apple-toolbar-btn h-8 w-8 ${
                    searchOpen || query ? 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text)]' : ''
                  }`}
                >
                  <Search className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setFiltersOpen((v) => !v)}
                  aria-label={tr('Filter activity log', 'فیلتر گزارش')}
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
              </div>

              {(searchOpen || query) && (
                <div className="apple-popover-enter relative w-64 sm:w-72">
                  <Search className="pointer-events-none absolute start-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--apple-text-muted)]" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={tr('Search email, action, summary, or IP…', 'جستجوی ایمیل، عملیات، خلاصه یا آی‌پی…')}
                    className="h-10 w-full rounded-full border border-[var(--apple-separator-strong)] bg-[var(--apple-surface)] py-2 ps-9 pe-8 text-xs outline-none focus:border-[var(--apple-blue)]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label={tr('Clear search', 'پاک کردن جستجو')}
                      className="m3-icon-btn absolute end-1.5 top-1/2 h-7 w-7 -translate-y-1/2"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="apple-glass-pill inline-flex h-10 items-center gap-0.5 rounded-full p-1">
              <button
                type="button"
                onClick={handleExport}
                aria-label={tr('Export CSV', 'خروجی CSV')}
                title={tr('Export CSV', 'خروجی CSV')}
                className="apple-toolbar-btn h-8 w-8"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
              {isAdmin && filtered.length > 0 && (
                <button
                  type="button"
                  onClick={() => setClearOpen(true)}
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

      {(filtersOpen || activeFilterCount > 0) && (
        <div className="apple-popover-enter flex flex-wrap items-center gap-2">
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'all' | AuditEvent['method'])}
            aria-label={tr('Filter by method', 'فیلتر متد')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All Methods', 'همه متدها')}</option>
            <option value="POST">POST</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </select>
          <select
            value={authFilter}
            onChange={(e) => setAuthFilter(e.target.value as 'all' | AuditEvent['auth'])}
            aria-label={tr('Filter by auth', 'فیلتر روش ورود')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All Auth', 'همه روش‌های ورود')}</option>
            <option value="keycloak">Keycloak SSO</option>
            <option value="oidc">OpenID Connect (OIDC)</option>
            <option value="saml">SAML 2.0</option>
            <option value="emailOAuth">Email OAuth</option>
            <option value="password">Password</option>
          </select>
          <select
            value={resultFilter}
            onChange={(e) => setResultFilter(e.target.value as 'all' | AuditEvent['result'])}
            aria-label={tr('Filter by result', 'فیلتر نتیجه')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All Results', 'همه نتایج')}</option>
            <option value="success">Success</option>
            <option value="denied">Denied</option>
            <option value="error">Error</option>
          </select>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setMethodFilter('all');
                setAuthFilter('all');
                setResultFilter('all');
              }}
              className="apple-toolbar-btn h-9 px-3 text-xs text-[var(--apple-blue)]"
            >
              {tr('Reset', 'بازنشانی')}
            </button>
          )}
        </div>
      )}

      <div className="apple-minimal-table">
        {filtered.length === 0 ? (
          <EmptyState title={tr('No matching activity events', 'رویدادی با این فیلترها پیدا نشد')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr>
                  <th className="px-4 text-start">{tr('Time', 'زمان')}</th>
                  <th className="px-3 text-start">{tr('Actor', 'انجام‌دهنده')}</th>
                  <th className="px-3 text-start">{tr('Action', 'عملیات')}</th>
                  <th className="px-3 text-start">{tr('Summary', 'شرح')}</th>
                  <th className="px-3 text-start">{tr('IP / Method', 'آی‌پی / متد')}</th>
                  <th className="px-4 text-end">{tr('Result', 'نتیجه')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--apple-separator)]">
                {auditPager.items.map((evt) => (
                  <tr
                    key={evt.id}
                    onClick={() => setInspectEvent(evt)}
                    className="cursor-pointer"
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap text-[var(--m3-text-secondary)]">
                      {formatDate(evt.time, lang, latinDigits, db.settings.timezone, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] ltr-isolate">{evt.email}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] ltr-isolate">{evt.action}</td>
                    <td className="px-3 py-2.5">{loc(evt.summary)}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--m3-text-muted)] ltr-isolate">
                      {evt.ip} · {evt.method}
                    </td>
                    <td className="px-4 py-2.5 text-end font-medium">
                      <span
                        className={
                          evt.result === 'success'
                            ? 'text-[var(--m3-success)]'
                            : 'text-[var(--m3-error)]'
                        }
                      >
                        {evt.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <TablePagination
              page={auditPager.page}
              totalPages={auditPager.totalPages}
              totalItems={auditPager.totalItems}
              startIndex={auditPager.startIndex}
              endIndex={auditPager.endIndex}
              onPageChange={auditPager.setPage}
            />
          </div>
        )}
      </div>

      <Drawer
        open={Boolean(inspectEvent)}
        onClose={() => setInspectEvent(null)}
        title={tr('Activity Event Detail', 'جزئیات رویداد فعالیت')}
        subtitle={inspectEvent?.id}
      >
        {inspectEvent && (
          <div className="space-y-3 text-xs">
            {[
              [tr('Action', 'عملیات'), inspectEvent.action],
              [tr('Summary', 'خلاصه'), loc(inspectEvent.summary)],
              [tr('Actor Email', 'ایمیل'), inspectEvent.email],
              [tr('HTTP Method', 'متد'), inspectEvent.method],
              [tr('Auth Method', 'احراز هویت'), inspectEvent.auth],
              [tr('Result', 'نتیجه'), inspectEvent.result],
              [tr('Duration', 'مدت'), `${inspectEvent.duration} ms`],
              [tr('IP Address', 'نشانی IP'), inspectEvent.ip],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between border-b border-[var(--m3-outline-subtle)] py-2"
              >
                <span className="text-[var(--m3-text-muted)]">{k}</span>
                <span className="font-mono font-medium ltr-isolate">{v}</span>
              </div>
            ))}
          </div>
        )}
      </Drawer>

      <ConfirmModal
        open={clearOpen}
        title={tr('Clear matching activity events?', 'پاکسازی رویدادهای فعالیت منطبق؟')}
        impact={tr(
          `${filtered.length} activity event(s) will be permanently removed.`,
          `${formatNum(filtered.length, lang, latinDigits)} رویداد فعالیت حذف خواهد شد.`
        )}
        description={tr('Consider exporting CSV first for compliance.', 'پیشنهاد می‌شود پیش از پاکسازی خروجی CSV بگیرید.')}
        confirmLabel={tr('Clear events', 'پاکسازی')}
        onConfirm={() => {
          const ids = new Set(filtered.map((e) => e.id));
          updateDb((prev) => ({ ...prev, audit: prev.audit.filter((e) => !ids.has(e.id)) }));
          showToast(tr('Activity events cleared', 'رویدادهای فعالیت پاک شد'));
          setClearOpen(false);
        }}
        onCancel={() => setClearOpen(false)}
      />
    </div>
  );
};
