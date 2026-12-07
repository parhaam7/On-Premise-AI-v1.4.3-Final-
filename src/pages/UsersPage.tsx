'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState, PageHeader, Switch } from '@ds/index.ts';
import { AlertTriangle, Check, Columns3, Copy, KeyRound, Plus, Search, SlidersHorizontal, Tag, Trash2, UserPlus, Users as UsersIcon, X, } from 'lucide-react';
import { isNode, useNow } from '@shared/index.ts';
import { useWorkspace } from '@features/workspace';
import {
  buildUsersClipboardTsv, getActiveRolesForUser, getMemberCloudSpend, getRoleModels, isAccountRole, } from '@features/workspace';
import { DAY, DEMO_PASSWORD } from '@features/workspace';
import {
  ACCOUNT_ROLE_LABELS, formatDate, formatNum, formatRelativeTime, formatUsd, } from '@features/workspace';
import type { AccountRole, User } from '@features/workspace';
import {
  ConfirmModal, CopyField, Drawer } from '@features/workspace';
import { UserLastActivity, UserPresenceStatus } from '@features/workspace';
import { TablePagination, usePagination } from '@features/workspace';

type OptionalColumn =
  | 'handle'
  | 'concurrency'
  | 'rpm'
  | 'balance'
  | 'requests'
  | 'created'
  | 'lastLogin'
  | 'notes';

export const UsersPage: React.FC = () => {
  const {
    db,
    updateDb,
    currentUser,
    navigate,
    addAudit,
    showToast,
    copyToClipboard,
    lang,
    latinDigits,
    tr,
    loc,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState<'all' | AccountRole>('all');
  const [presenceFilter, setPresenceFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [accessFilter, setAccessFilter] = useState<'all' | 'active' | 'revoked'>('all');
  const [accessRoleFilter, setAccessRoleFilter] = useState('all');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [extraCols, setExtraCols] = useState<OptionalColumn[]>([]);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const colMenuRef = useRef<HTMLDivElement | null>(null);
  const isColMenuVisible = colMenuOpen && selectedIds.length === 0;

  useEffect(() => {
    if (!isColMenuVisible) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (colMenuRef.current && isNode(event.target) && !colMenuRef.current.contains(event.target)) {
        setColMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setColMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isColMenuVisible]);

  // Create / Edit User Drawer
  const [createOpen, setCreateOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formHandle, setFormHandle] = useState('');
  const [formRole, setFormRole] = useState<AccountRole>('user');
  const [formGroupId, setFormGroupId] = useState(db.groups[1]?.id || db.groups[0]?.id || 'grp-eng');
  const [formNotes, setFormNotes] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formAssignRoleIds, setFormAssignRoleIds] = useState<string[]>([]);
  const [createdCreds, setCreatedCreds] = useState<{ email: string; password: string } | null>(null);
  const [addingGroupOpen, setAddingGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');

  // Custom Attributes Drawer
  const [attrOpen, setAttrOpen] = useState(false);
  const [newAttrLabel, setNewAttrLabel] = useState('');

  // Bulk Assign Role Modal/Drawer
  const [bulkRoleOpen, setBulkRoleOpen] = useState(false);
  const [bulkTargetRoleId, setBulkTargetRoleId] = useState(db.roles[0]?.id || '');

  // Delete confirm & clipboard copy feedback
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[] | null>(null);
  const [copiedTable, setCopiedTable] = useState(false);
  const [copiedRowId, setCopiedRowId] = useState<string | null>(null);

  const now = useNow();

  const userRequestCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of db.usage) {
      map.set(r.user, (map.get(r.user) || 0) + 1);
    }
    return map;
  }, [db.usage]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.users.filter((u) => {
      if (groupFilter !== 'all' && u.groupId !== groupFilter) return false;
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (presenceFilter === 'online' && !(u.active && u.online)) return false;
      if (presenceFilter === 'offline' && u.active && u.online) return false;
      if (accessFilter === 'active' && !u.active) return false;
      if (accessFilter === 'revoked' && u.active) return false;
      if (accessRoleFilter !== 'all') {
        const hasRole = db.memberships.some(
          (m) => m.user === u.id && m.roleId === accessRoleFilter && m.expires > now
        );
        if (!hasRole) return false;
      }
      if (!q) return true;
      const userKeys = db.keys.filter((k) => k.user === u.id);
      const keyMatch = userKeys.some((k) => k.secret.toLowerCase().includes(q));
      const nameStr = Array.isArray(u.name) ? u.name.join(' ').toLowerCase() : u.name.toLowerCase();
      return (
        u.email.toLowerCase().includes(q) ||
        u.handle.toLowerCase().includes(q) ||
        nameStr.includes(q) ||
        u.notes.toLowerCase().includes(q) ||
        keyMatch
      );
    });
  }, [
    db.users,
    db.memberships,
    db.keys,
    search,
    groupFilter,
    roleFilter,
    presenceFilter,
    accessFilter,
    accessRoleFilter,
    now,
  ]);

  const usersPagination = usePagination(filteredUsers);

  const toggleUserAccess = (user: User, nextActive: boolean) => {
    if (user.id === currentUser?.id && !nextActive) {
      showToast(tr('You cannot revoke your own active session.', 'نمی‌توانید دسترسی حساب فعلی خود را لغو کنید.'), {
        problem: true,
      });
      return;
    }
    const prevActive = user.active;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === user.id
          ? { ...u, active: nextActive, online: nextActive ? u.online : false }
          : u
      ),
    }));
    addAudit(
      nextActive ? 'user.enable' : 'user.revoke',
      [
        `${nextActive ? 'Re-enabled' : 'Revoked'} workspace access for ${user.email}`,
        `${nextActive ? 'بازگردانی' : 'لغو کامل'} دسترسی محیط کار برای ${user.email}`,
      ],
      { targetUserId: user.id }
    );
    showToast(
      nextActive
        ? tr(`Access re-enabled for ${loc(user.name)}`, `دسترسی ${loc(user.name)} فعال شد`)
        : tr(`Access revoked for ${loc(user.name)}`, `دسترسی ${loc(user.name)} لغو شد`),
      {
        undo: () => {
          updateDb((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.id === user.id ? { ...u, active: prevActive } : u)),
          }));
        },
      }
    );
  };

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
    let pw = 'Tmp-';
    for (let i = 0; i < 10; i++) {
      pw += chars[Math.floor(Math.random() * chars.length)];
    }
    setFormPassword(pw);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    const emailNorm = formEmail.trim().toLowerCase();
    if (!formName.trim() || !emailNorm) return;
    if (db.users.some((u) => u.email.toLowerCase() === emailNorm)) {
      showToast(tr('Email already exists.', 'این ایمیل از قبل ثبت شده است.'), { problem: true });
      return;
    }
    const pw = formPassword.trim() || DEMO_PASSWORD;
    const id = `u-${Date.now()}`;
    const createdAt = Date.now();
    const handle = formHandle.trim() || emailNorm.split('@')[0] || emailNorm;

    updateDb((prev) => ({
      ...prev,
      users: [
        ...prev.users,
        {
          id,
          email: emailNorm,
          handle,
          name: [formName.trim(), formName.trim()],
          role: formRole,
          groupId: formGroupId,
          active: true,
          online: false,
          lastActivity: createdAt,
          lastLogin: null,
          mustChangePassword: true,
          password: pw,
          concurrency: prev.settings.defaultConcurrency,
          rpm: prev.settings.defaultRpm,
          balance: 0,
          ledger: [],
          attributes: {},
          notes: formNotes.trim(),
          identity: true,
          oidcLinked: true,
          created: createdAt,
        },
      ],
      memberships: [
        ...prev.memberships,
        ...formAssignRoleIds.map((rid) => {
          const r = prev.roles.find((x) => x.id === rid);
          return {
            id: `mem-${id}-${rid}`,
            user: id,
            roleId: rid,
            expires: createdAt + (r?.validity || 30) * DAY,
            rpm: null,
            created: createdAt,
            via: 'direct' as const,
          };
        }),
      ],
    }));

    addAudit('user.create', [`Created user ${emailNorm}`, `ایجاد کاربر ${emailNorm}`], {
      method: 'POST',
      targetUserId: id,
    });
    setCreatedCreds({ email: emailNorm, password: pw });
    setFormName('');
    setFormEmail('');
    setFormHandle('');
    setFormNotes('');
    setFormAssignRoleIds([]);
    setAddingGroupOpen(false);
    setNewGroupName('');
    setNewGroupDesc('');
  };

  const handleCreateInlineGroup = () => {
    const cleanName = newGroupName.trim();
    if (!cleanName) {
      showToast(tr('Please enter a group name.', 'لطفاً نام گروه را وارد کنید.'), { problem: true });
      return;
    }
    const exists = db.groups.some((g) => {
      const names = Array.isArray(g.name) ? g.name : [g.name];
      return names.some((n) => n.trim().toLowerCase() === cleanName.toLowerCase());
    });
    if (exists) {
      showToast(
        tr('A group with this name already exists.', 'گروهی با این نام از قبل وجود دارد.'),
        { problem: true }
      );
      return;
    }
    const cleanDesc = newGroupDesc.trim();
    const id = `grp-${Date.now()}`;
    updateDb((prev) => ({
      ...prev,
      groups: [
        ...prev.groups,
        {
          id,
          name: [cleanName, cleanName],
          description: [cleanDesc, cleanDesc],
          created: Date.now(),
        },
      ],
    }));
    setFormGroupId(id);
    addAudit(
      'group.create',
      [
        `Created group "${cleanName}" while adding a new user`,
        `ایجاد گروه «${cleanName}» هنگام افزودن کاربر جدید`,
      ],
      { method: 'POST' }
    );
    setNewGroupName('');
    setNewGroupDesc('');
    setAddingGroupOpen(false);
    showToast(
      tr(`Group "${cleanName}" created and selected`, `گروه «${cleanName}» ساخته و انتخاب شد`)
    );
  };

  const handleBulkPause = () => {
    const targets = selectedIds.filter((id) => id !== currentUser?.id);
    if (!targets.length) return;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        targets.includes(u.id) ? { ...u, active: false, online: false } : u
      ),
    }));
    addAudit('user.bulk_revoke', [`Revoked access for ${targets.length} users`, `لغو دسترسی ${targets.length} کاربر`]);
    showToast(tr(`Revoked ${targets.length} users`, `دسترسی ${targets.length} کاربر لغو شد`));
    setSelectedIds([]);
  };

  const handleBulkAssignRole = () => {
    if (!bulkTargetRoleId || !selectedIds.length) return;
    const role = db.roles.find((r) => r.id === bulkTargetRoleId);
    if (!role) return;
    const ts = Date.now();
    updateDb((prev) => {
      const existing = new Set(
        prev.memberships.filter((m) => m.roleId === bulkTargetRoleId).map((m) => m.user)
      );
      const additions = selectedIds
        .filter((uid) => !existing.has(uid))
        .map((uid) => ({
          id: `mem-${uid}-${bulkTargetRoleId}-${ts}`,
          user: uid,
          roleId: bulkTargetRoleId,
          expires: ts + (role.validity || 30) * DAY,
          rpm: null,
          created: ts,
          via: 'direct' as const,
        }));
      return { ...prev, memberships: [...prev.memberships, ...additions] };
    });
    addAudit('rule.bulk_assign', [
      `Assigned ${selectedIds.length} users to ${loc(role.name)}`,
      `اختصاص ${selectedIds.length} کاربر به قانون ${loc(role.name)}`,
    ]);
    showToast(tr('Rule assigned to selected users', 'قانون به کاربران انتخاب‌شده اختصاص یافت'));
    setBulkRoleOpen(false);
    setSelectedIds([]);
  };

  const confirmDelete = () => {
    if (!deleteTargetIds) return;
    const safeTargets = deleteTargetIds.filter((id) => id !== currentUser?.id);
    updateDb((prev) => ({
      ...prev,
      users: prev.users.filter((u) => !safeTargets.includes(u.id)),
      memberships: prev.memberships.filter((m) => !safeTargets.includes(m.user)),
      keys: prev.keys.filter((k) => !safeTargets.includes(k.user)),
    }));
    addAudit('user.delete', [`Deleted ${safeTargets.length} user(s)`, `حذف ${safeTargets.length} کاربر`], {
      method: 'DELETE',
    });
    showToast(tr(`Deleted ${safeTargets.length} user(s)`, `${safeTargets.length} کاربر حذف شد`));
    setDeleteTargetIds(null);
    setSelectedIds([]);
  };

  const onlineCount = db.users.filter((u) => u.active && u.online).length;
  const activeCount = db.users.filter((u) => u.active).length;

  const optionalColumnDefs: Array<{ id: OptionalColumn; label: string }> = [
    { id: 'handle', label: tr('Username', 'نام کاربری') },
    { id: 'concurrency', label: tr('Concurrency', 'هم‌زمانی') },
    { id: 'rpm', label: tr('Max RPM', 'سقف RPM') },
    { id: 'balance', label: tr('Balance', 'اعتبار') },
    { id: 'requests', label: tr('Total Requests', 'کل درخواست‌ها') },
    { id: 'created', label: tr('Joined', 'عضویت') },
    { id: 'lastLogin', label: tr('Last Sign-In', 'آخرین ورود') },
    { id: 'notes', label: tr('Notes', 'یادداشت') },
  ];

  const toggleExtraCol = (col: OptionalColumn) =>
    setExtraCols((prev) => (prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]));

  const handleCopyUsersToClipboard = (usersToCopy: User[], singleRowId?: string) => {
    if (usersToCopy.length === 0) return;
    const tsv = buildUsersClipboardTsv(db, usersToCopy, {
      lang,
      latinDigits,
      extraCols,
      now: Date.now(),
      includeHeader: !singleRowId,
    });
    const firstUser = usersToCopy[0];
    const toastMsg =
      singleRowId && firstUser
        ? tr(
            `Copied ${loc(firstUser.name)} to clipboard`,
            `اطلاعات ${loc(firstUser.name)} در کلیپ‌بورد کپی شد`
          )
      : tr(
          `Copied ${formatNum(usersToCopy.length, lang, latinDigits)} user(s) to clipboard`,
          `اطلاعات ${formatNum(usersToCopy.length, lang, latinDigits)} کاربر در کلیپ‌بورد کپی شد`
        );
    copyToClipboard(tsv, toastMsg);
    if (singleRowId) {
      setCopiedRowId(singleRowId);
      window.setTimeout(() => {
        setCopiedRowId((prev) => (prev === singleRowId ? null : prev));
      }, 1500);
    } else {
      setCopiedTable(true);
      window.setTimeout(() => setCopiedTable(false), 1500);
    }
  };

  const activeFilterCount =
    (groupFilter !== 'all' ? 1 : 0) +
    (roleFilter !== 'all' ? 1 : 0) +
    (presenceFilter !== 'all' ? 1 : 0) +
    (accessFilter !== 'all' ? 1 : 0) +
    (accessRoleFilter !== 'all' ? 1 : 0);

  return (
    <div className="space-y-4 apple-stagger">
      <PageHeader
        title={tr('Users', 'کاربران')}
        subtitle={tr(
          `${formatNum(onlineCount, lang, latinDigits)} online · ${formatNum(activeCount, lang, latinDigits)} active of ${formatNum(db.users.length, lang, latinDigits)} total across ${formatNum(db.groups.length, lang, latinDigits)} groups`,
          `${formatNum(onlineCount, lang, latinDigits)} آنلاین · ${formatNum(activeCount, lang, latinDigits)} فعال از ${formatNum(db.users.length, lang, latinDigits)} کاربر در ${formatNum(db.groups.length, lang, latinDigits)} گروه`
        )}
        toolbar={
          <div className="grid w-full items-center">
            {/* Normal Header Action Buttons — smoothly fade out when a selection is made */}
            <div
              aria-hidden={selectedIds.length > 0}
              className={`col-start-1 row-start-1 flex flex-wrap items-center justify-between gap-2.5 transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                selectedIds.length > 0
                  ? 'pointer-events-none scale-[0.985] opacity-0 select-none'
                  : 'pointer-events-auto scale-100 opacity-100'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  tabIndex={selectedIds.length > 0 ? -1 : 0}
                  onClick={() => {
                    setCreatedCreds(null);
                    setAddingGroupOpen(false);
                    setNewGroupName('');
                    setNewGroupDesc('');
                    generateTempPassword();
                    setCreateOpen(true);
                  }}
                  className="m3-btn-filled h-10 px-4.5 text-[13px] font-semibold"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{tr('Add User', 'کاربر جدید')}</span>
                </button>

                {/* Series B Compact Grouped Liquid Glass Action Pill (Popover lives outside glass stacking context) */}
                <div ref={colMenuRef} className="relative inline-flex">
                  <div className="apple-glass-pill inline-flex h-10 items-center gap-0.5 rounded-full p-1">
                    <button
                      type="button"
                      tabIndex={selectedIds.length > 0 ? -1 : 0}
                      onClick={() => setSearchOpen((v) => !v)}
                      aria-label={tr('Search users', 'جستجوی کاربران')}
                      aria-pressed={searchOpen || Boolean(search)}
                      title={tr('Search users', 'جستجوی کاربران')}
                      className={`apple-toolbar-btn h-8 w-8 ${
                        searchOpen || search ? 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text)]' : ''
                      }`}
                    >
                      <Search className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      tabIndex={selectedIds.length > 0 ? -1 : 0}
                      onClick={() => setFiltersOpen((v) => !v)}
                      aria-label={tr('Filter users', 'فیلتر کاربران')}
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
                      type="button"
                      tabIndex={selectedIds.length > 0 ? -1 : 0}
                      onClick={() => setColMenuOpen((v) => !v)}
                      aria-label={tr('Columns', 'ستون‌ها')}
                      aria-pressed={isColMenuVisible}
                      aria-expanded={isColMenuVisible}
                      title={tr('Columns', 'ستون‌ها')}
                      className={`apple-toolbar-btn h-8 w-8 ${
                        isColMenuVisible || extraCols.length > 0
                          ? 'bg-[var(--apple-fill-tertiary)] text-[var(--apple-text)]'
                          : ''
                      }`}
                    >
                      <Columns3 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {isColMenuVisible && (
                    <div
                      role="menu"
                      className="apple-glass-popover apple-popover-enter absolute start-0 top-full z-50 mt-2 w-52 rounded-[16px] p-2"
                    >
                      <div className="px-2.5 py-1 text-[11px] font-medium text-[var(--apple-text-muted)]">
                        {tr('Optional Columns', 'ستون‌های اختیاری')}
                      </div>
                      {optionalColumnDefs.map((col) => (
                        <label
                          key={col.id}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-[var(--apple-fill-quaternary)]"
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
                    </div>
                  )}
                </div>

                {/* Expandable Minimal Search Pill */}
                {(searchOpen || search) && (
                  <div className="apple-popover-enter relative w-64 sm:w-72">
                    <Search className="pointer-events-none absolute start-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--apple-text-muted)]" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      tabIndex={selectedIds.length > 0 ? -1 : 0}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={tr(
                        'Search name, email, handle, key…',
                        'جستجوی نام، ایمیل، کلید…'
                      )}
                      className="h-10 w-full rounded-full border border-[var(--apple-separator-strong)] bg-[var(--apple-surface)] py-2 ps-9 pe-8 text-xs outline-none focus:border-[var(--apple-blue)]"
                    />
                    {search && (
                      <button
                        type="button"
                        tabIndex={selectedIds.length > 0 ? -1 : 0}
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

              {/* End: Quiet Minimal Secondary Utility Pill (Copy Data & Custom Attributes) */}
              <div className="apple-glass-pill inline-flex h-10 items-center gap-0.5 rounded-full p-1">
                <button
                  type="button"
                  tabIndex={selectedIds.length > 0 ? -1 : 0}
                  data-testid="copy-users-btn"
                  disabled={filteredUsers.length === 0}
                  onClick={() => handleCopyUsersToClipboard(filteredUsers)}
                  aria-label={copiedTable ? tr('Copied', 'کپی شد') : tr('Copy Data', 'کپی اطلاعات')}
                  title={copiedTable ? tr('Copied', 'کپی شد') : tr('Copy Data', 'کپی اطلاعات')}
                  className="apple-toolbar-btn h-8 w-8 disabled:opacity-40"
                >
                  {copiedTable ? (
                    <Check className="h-3.5 w-3.5 text-[var(--apple-green)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  tabIndex={selectedIds.length > 0 ? -1 : 0}
                  onClick={() => setAttrOpen(true)}
                  aria-label={tr('Custom Attributes', 'فیلدهای سفارشی')}
                  title={tr('Custom Attributes', 'فیلدهای سفارشی')}
                  className="apple-toolbar-btn h-8 w-8"
                >
                  <Tag className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Bulk Selection Bar — smoothly fades in right in place when users are selected */}
            <div
              aria-hidden={selectedIds.length === 0}
              className={`col-start-1 row-start-1 flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-full border border-[var(--apple-blue-border)] bg-[var(--apple-blue-tint)] px-4 py-1 text-xs text-[var(--apple-blue-text-on-tint)] transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] dark:text-[#66B2FF] ${
                selectedIds.length > 0
                  ? 'pointer-events-auto scale-100 opacity-100'
                  : 'pointer-events-none scale-[0.985] opacity-0 select-none'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold tabular-nums">
                  {formatNum(selectedIds.length, lang, latinDigits)} {tr('selected', 'انتخاب شده')}
                </span>
                <button
                  type="button"
                  tabIndex={selectedIds.length > 0 ? 0 : -1}
                  onClick={() => setSelectedIds([])}
                  aria-label={tr('Clear selection', 'لغو انتخاب')}
                  className="apple-toolbar-btn h-6 w-6 text-[var(--apple-blue-text-on-tint)] dark:text-[#66B2FF]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  tabIndex={selectedIds.length > 0 ? 0 : -1}
                  onClick={() =>
                    handleCopyUsersToClipboard(
                      filteredUsers.filter((u) => selectedIds.includes(u.id))
                    )
                  }
                  className="apple-chip inline-flex items-center gap-1 rounded-full bg-[var(--apple-surface)] px-3 py-1 font-medium text-[var(--apple-text)]"
                >
                  <Copy className="h-3 w-3" />
                  <span>{tr('Copy Selected', 'کپی انتخاب‌شده‌ها')}</span>
                </button>
                <button
                  type="button"
                  tabIndex={selectedIds.length > 0 ? 0 : -1}
                  onClick={() => setBulkRoleOpen(true)}
                  className="apple-chip rounded-full bg-[var(--apple-surface)] px-3 py-1 font-medium text-[var(--apple-text)]"
                >
                  {tr('Assign AI Rule', 'اختصاص قانون AI')}
                </button>
                <button
                  type="button"
                  tabIndex={selectedIds.length > 0 ? 0 : -1}
                  onClick={handleBulkPause}
                  className="apple-chip rounded-full bg-[var(--apple-surface)] px-3 py-1 font-medium text-[var(--apple-orange)]"
                >
                  {tr('Revoke Access', 'لغو دسترسی')}
                </button>
                <button
                  type="button"
                  tabIndex={selectedIds.length > 0 ? 0 : -1}
                  onClick={() => setDeleteTargetIds(selectedIds)}
                  className="apple-chip rounded-full bg-[var(--apple-red-solid)] px-3 py-1 font-medium text-white"
                >
                  {tr('Delete', 'حذف')}
                </button>
              </div>
            </div>
          </div>
        }
      />

      {/* Collapsible Minimal Filter Strip (Preserves 100% of filters without visual clutter) */}
      {(filtersOpen || activeFilterCount > 0) && (
        <div className="apple-popover-enter flex flex-wrap items-center gap-2">
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            aria-label={tr('Filter by group', 'فیلتر گروه')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All Groups', 'همه گروه‌ها')}</option>
            {db.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {loc(g.name)}
              </option>
            ))}
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | AccountRole)}
            aria-label={tr('Filter by user role', 'فیلتر نقش کاربری')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All User Roles', 'همه نقش‌های کاربری')}</option>
            <option value="admin">{loc(ACCOUNT_ROLE_LABELS.admin)}</option>
            <option value="manager">{loc(ACCOUNT_ROLE_LABELS.manager)}</option>
            <option value="user">{loc(ACCOUNT_ROLE_LABELS.user)}</option>
          </select>

          <select
            value={presenceFilter}
            onChange={(e) => setPresenceFilter(e.target.value as 'all' | 'online' | 'offline')}
            aria-label={tr('Filter by online presence', 'فیلتر وضعیت آنلاین')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('Online & Offline', 'آنلاین و آفلاین')}</option>
            <option value="online">{tr('Online now', 'آنلاین')}</option>
            <option value="offline">{tr('Offline', 'آفلاین')}</option>
          </select>

          <select
            value={accessFilter}
            onChange={(e) => setAccessFilter(e.target.value as 'all' | 'active' | 'revoked')}
            aria-label={tr('Filter by access state', 'فیلتر وضعیت دسترسی')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All Access', 'همه دسترسی‌ها')}</option>
            <option value="active">{tr('Enabled', 'فعال')}</option>
            <option value="revoked">{tr('Revoked', 'مسدود')}</option>
          </select>

          <select
            value={accessRoleFilter}
            onChange={(e) => setAccessRoleFilter(e.target.value)}
            aria-label={tr('Filter by AI rule', 'فیلتر قانون دسترسی')}
            className="h-9 rounded-full border border-[var(--apple-separator)] bg-[var(--apple-surface)] px-3.5 text-xs outline-none focus:border-[var(--apple-blue)]"
          >
            <option value="all">{tr('All AI Rules', 'همه قوانین AI')}</option>
            {db.roles.map((r) => (
              <option key={r.id} value={r.id}>
                {loc(r.name)}
              </option>
            ))}
          </select>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setGroupFilter('all');
                setRoleFilter('all');
                setPresenceFilter('all');
                setAccessFilter('all');
                setAccessRoleFilter('all');
              }}
              className="apple-toolbar-btn h-9 px-3 text-xs text-[var(--apple-blue)]"
            >
              {tr('Reset', 'بازنشانی')}
            </button>
          )}
        </div>
      )}

      {/* Minimal Users Table (Series B) */}
      <div className="apple-minimal-table">
        {filteredUsers.length === 0 ? (
          <EmptyState
            title={tr('No users match your filters', 'کاربری با این فیلترها پیدا نشد')}
            description={tr('Try clearing search or group filters.', 'فیلترهای جستجو یا گروه را پاک کنید.')}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr>
                  <th className="w-10 px-4">
                    <input
                      type="checkbox"
                      aria-label={tr('Select all', 'انتخاب همه')}
                      checked={
                        filteredUsers.length > 0 &&
                        filteredUsers.every((u) => selectedIds.includes(u.id))
                      }
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? filteredUsers.map((u) => u.id) : [])
                      }
                      className="accent-[var(--m3-primary)]"
                    />
                  </th>
                  <th className="px-3 py-3 text-start">{tr('User', 'کاربر')}</th>
                  <th className="px-3 py-3 text-start">{tr('Status', 'وضعیت')}</th>
                  <th
                    data-testid="users-col-last-activity"
                    className="px-3 py-3 text-start whitespace-nowrap"
                  >
                    {tr('Last Activity', 'آخرین فعالیت')}
                  </th>
                  <th className="px-3 py-3 text-start">{tr('Group', 'گروه')}</th>
                  <th className="px-3 py-3 text-start">{tr('User Role', 'نقش کاربری')}</th>
                  <th className="px-3 py-3 text-start">{tr('AI Rules', 'قوانین AI')}</th>
                  {extraCols.includes('handle') && <th className="px-3 py-3 text-start">{tr('Username', 'نام کاربری')}</th>}
                  {extraCols.includes('concurrency') && <th className="px-3 py-3 text-end">{tr('Concurrency', 'هم‌زمانی')}</th>}
                  {extraCols.includes('rpm') && <th className="px-3 py-3 text-end">RPM</th>}
                  {extraCols.includes('balance') && <th className="px-3 py-3 text-end">{tr('Balance', 'اعتبار')}</th>}
                  {extraCols.includes('requests') && <th className="px-3 py-3 text-end">{tr('Requests', 'درخواست')}</th>}
                  {extraCols.includes('created') && <th className="px-3 py-3 text-start">{tr('Joined', 'عضویت')}</th>}
                  {extraCols.includes('lastLogin') && <th className="px-3 py-3 text-start">{tr('Last Sign-In', 'آخرین ورود')}</th>}
                  {extraCols.includes('notes') && <th className="px-3 py-3 text-start">{tr('Notes', 'یادداشت')}</th>}
                  <th className="px-4 py-3 text-end">{tr('Access', 'دسترسی')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--m3-outline-subtle)]">
                {usersPagination.items.map((user) => {
                  const group = db.groups.find((g) => g.id === user.groupId);
                  const activeRoles = getActiveRolesForUser(db, user.id, now);
                  const atCap = activeRoles.some(
                    (r) =>
                      r.daily && getMemberCloudSpend(db, user.id, r.id, DAY, now) >= r.daily
                  );
                  const initials = loc(user.name).slice(0, 2).toUpperCase();
                  return (
                    <tr
                      key={user.id}
                      onClick={() => navigate('user-detail', user.id)}
                      className="group cursor-pointer transition-colors hover:bg-[var(--m3-surface-low)]"
                    >
                      <td
                        className="px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(user.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, user.id]
                                : prev.filter((x) => x !== user.id)
                            )
                          }
                          className="accent-[var(--m3-primary)]"
                        />
                      </td>

                      {/* User Identity */}
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--m3-primary-container)] text-[11px] font-bold text-[var(--m3-on-primary-container)]">
                            {initials}
                            <span
                              className={`absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--m3-surface)] ${
                                user.active && user.online
                                  ? 'bg-[var(--m3-success)]'
                                  : 'bg-[var(--m3-text-muted)]/50'
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-semibold text-[var(--m3-text)]">
                              <span className="truncate">{loc(user.name)}</span>
                              {atCap && (
                                <AlertTriangle
                                  className="h-3.5 w-3.5 shrink-0 text-[var(--m3-warning)]"
                                  aria-label={tr('At daily cap', 'در سقف روزانه')}
                                />
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCopyUsersToClipboard([user], user.id);
                                }}
                                aria-label={tr(
                                  `Copy row data for ${loc(user.name)}`,
                                  `کپی اطلاعات ${loc(user.name)}`
                                )}
                                title={tr('Copy user data to clipboard', 'کپی اطلاعات کاربر در کلیپ‌بورد')}
                                className={`m3-icon-btn h-6 w-6 shrink-0 text-[var(--m3-text-muted)] transition-opacity duration-150 hover:text-[var(--apple-blue)] ${
                                  copiedRowId === user.id
                                    ? 'pointer-events-auto opacity-100'
                                    : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100'
                                }`}
                              >
                                {copiedRowId === user.id ? (
                                  <Check className="h-3.5 w-3.5 text-[var(--m3-success)]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                            <div className="truncate font-mono text-[11px] text-[var(--m3-text-muted)] ltr-isolate">
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Online / Offline Status Badge */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <UserPresenceStatus
                          online={user.online}
                          active={user.active}
                          lastActivity={user.lastActivity}
                          variant="badge"
                        />
                      </td>

                      {/* Dedicated Last Activity Column */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <UserLastActivity
                          lastActivity={user.lastActivity}
                          online={user.online}
                          active={user.active}
                        />
                      </td>

                      {/* Assigned Group */}
                      <td className="px-3 py-3 whitespace-nowrap text-[var(--m3-text-secondary)]">
                        {loc(group?.name) || '–'}
                      </td>

                      {/* Account Role */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span className="font-medium text-[var(--m3-text)]">
                          {loc(ACCOUNT_ROLE_LABELS[user.role])}
                        </span>
                      </td>

                      {/* Assigned AI Roles (rules only, no model names or counts) */}
                      <td className="px-3 py-3">
                        {user.role === 'admin' ? (
                          <span className="text-[var(--m3-text-muted)]">
                            {tr('Workspace Admin', 'مدیر کل')}
                          </span>
                        ) : activeRoles.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1 text-[11.5px] text-[var(--m3-text)]">
                            <span>{activeRoles.map((r) => loc(r.name)).join(' · ')}</span>
                          </div>
                        ) : (
                          <span className="text-[var(--m3-text-muted)]">
                            {tr('None assigned', 'بدون قانون')}
                          </span>
                        )}
                      </td>

                      {extraCols.includes('handle') && (
                        <td className="px-3 py-3 font-mono text-[11px] text-[var(--m3-text-secondary)] ltr-isolate">
                          @{user.handle}
                        </td>
                      )}
                      {extraCols.includes('concurrency') && (
                        <td className="px-3 py-3 text-end font-mono tabular-nums">
                          {user.concurrency || tr('Default', 'پیش‌فرض')}
                        </td>
                      )}
                      {extraCols.includes('rpm') && (
                        <td className="px-3 py-3 text-end font-mono tabular-nums">
                          {user.rpm || tr('Default', 'پیش‌فرض')}
                        </td>
                      )}
                      {extraCols.includes('balance') && (
                        <td className="px-3 py-3 text-end font-mono tabular-nums ltr-isolate">
                          {formatUsd(user.balance, lang, latinDigits)}
                        </td>
                      )}
                      {extraCols.includes('requests') && (
                        <td className="px-3 py-3 text-end font-mono tabular-nums">
                          {formatNum(userRequestCounts.get(user.id) || 0, lang, latinDigits)}
                        </td>
                      )}
                      {extraCols.includes('created') && (
                        <td className="px-3 py-3 whitespace-nowrap text-[var(--m3-text-secondary)]">
                          {formatDate(user.created, lang, latinDigits, db.settings.timezone)}
                        </td>
                      )}
                      {extraCols.includes('lastLogin') && (
                        <td className="px-3 py-3 whitespace-nowrap text-[var(--m3-text-secondary)]">
                          {formatRelativeTime(user.lastLogin, lang, latinDigits, now)}
                        </td>
                      )}
                      {extraCols.includes('notes') && (
                        <td className="max-w-[180px] truncate px-3 py-3 text-[var(--m3-text-muted)]">
                          {user.notes || '–'}
                        </td>
                      )}

                      {/* Master Access Toggle Switch */}
                      <td
                        className="px-4 py-3 text-end whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end">
                          <Switch
                            size="sm"
                            checked={user.active}
                            disabled={user.id === currentUser?.id}
                            ariaLabel={tr(
                              `Toggle access for ${loc(user.name)}`,
                              `تغییر وضعیت دسترسی ${loc(user.name)}`
                            )}
                            onChange={(next) => toggleUserAccess(user, next)}
                          />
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
          page={usersPagination.page}
          totalPages={usersPagination.totalPages}
          totalItems={usersPagination.totalItems}
          startIndex={usersPagination.startIndex}
          endIndex={usersPagination.endIndex}
          pageSize={usersPagination.pageSize}
          onPageChange={usersPagination.setPage}
        />
      </div>

      {/* Add User Drawer */}
      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={tr('Add New User', 'افزودن کاربر جدید')}
        subtitle={tr(
          'Assign group, user role, and initial AI rules.',
          'تعیین گروه، نقش کاربری و قوانین اولیه هوش مصنوعی.'
        )}
      >
        {createdCreds ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[var(--m3-success-bg)] p-4 text-xs text-[var(--m3-success)]">
              <div className="font-semibold">
                {tr('User account created!', 'حساب کاربر با موفقیت ساخته شد!')}
              </div>
              <p className="mt-1">
                {tr(
                  'Share these one-time sign-in credentials securely. The user will be prompted to change their password on first sign-in.',
                  'این مشخصات ورود یک‌بارمصرف را به شکل امن تحویل دهید. کاربر در اولین ورود ملزم به تغییر رمز خواهد بود.'
                )}
              </p>
            </div>
            <CopyField label={tr('Email', 'ایمیل')} value={createdCreds.email} />
            <CopyField
              label={tr('Temporary password (shown once)', 'رمز موقت (نمایش یک‌باره)')}
              value={createdCreds.password}
            />
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="w-full rounded-xl bg-[var(--m3-primary)] py-2.5 text-sm font-semibold text-white"
            >
              {tr('Done', 'پایان')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="add-user-full-name"
                  className="mb-1 block text-xs font-medium text-[var(--m3-text-secondary)]"
                >
                  {tr('Full name', 'نام کامل')}
                </label>
                <input
                  id="add-user-full-name"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs outline-none focus:border-[var(--m3-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="add-user-work-email"
                  className="mb-1 block text-xs font-medium text-[var(--m3-text-secondary)]"
                >
                  {tr('Work email', 'ایمیل سازمانی')}
                </label>
                <input
                  id="add-user-work-email"
                  type="email"
                  dir="ltr"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--m3-primary)]"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="add-user-group-select"
                    className="block text-xs font-medium text-[var(--m3-text-secondary)]"
                  >
                    {tr('Group', 'گروه')}
                  </label>
                  <button
                    type="button"
                    data-testid="add-user-new-group-toggle"
                    onClick={() => setAddingGroupOpen((v) => !v)}
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[var(--m3-primary)] hover:underline"
                  >
                    {!addingGroupOpen && <Plus className="h-3 w-3" />}
                    <span>{addingGroupOpen ? tr('Close', 'بستن') : tr('New Group', 'گروه جدید')}</span>
                  </button>
                </div>
                <select
                  id="add-user-group-select"
                  data-testid="add-user-group-select"
                  value={formGroupId}
                  onChange={(e) => setFormGroupId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs outline-none focus:border-[var(--m3-primary)]"
                >
                  {db.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {loc(g.name)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="add-user-role-select"
                  className="mb-1 block text-xs font-medium text-[var(--m3-text-secondary)]"
                >
                  {tr('User Role', 'نقش کاربری')}
                </label>
                <select
                  id="add-user-role-select"
                  value={formRole}
                  onChange={(e) => {
                    if (isAccountRole(e.target.value)) setFormRole(e.target.value);
                  }}
                  className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs outline-none focus:border-[var(--m3-primary)]"
                >
                  <option value="user">{loc(ACCOUNT_ROLE_LABELS.user)}</option>
                  <option value="manager">{loc(ACCOUNT_ROLE_LABELS.manager)}</option>
                  <option value="admin">{loc(ACCOUNT_ROLE_LABELS.admin)}</option>
                </select>
              </div>
            </div>

            {addingGroupOpen && (
              <div
                data-testid="add-user-new-group-panel"
                className="space-y-2.5 rounded-2xl border border-[var(--m3-primary)]/30 bg-[var(--m3-surface-low)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--m3-text)]">
                    {tr('Create New Group', 'ایجاد گروه جدید')}
                  </span>
                  <span className="text-[11px] text-[var(--m3-text-muted)]">
                    {tr('Will be selected automatically', 'به‌صورت خودکار انتخاب می‌شود')}
                  </span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="add-user-new-group-name"
                      className="mb-1 block text-[11px] font-medium text-[var(--m3-text-secondary)]"
                    >
                      {tr('Group Name', 'نام گروه')}
                    </label>
                    <input
                      id="add-user-new-group-name"
                      type="text"
                      data-testid="add-user-new-group-name"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateInlineGroup();
                        }
                      }}
                      placeholder={tr('e.g. Security Engineering', 'مثلاً مهندسی امنیت')}
                      className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface)] px-3 py-1.5 text-xs outline-none focus:border-[var(--m3-primary)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="add-user-new-group-desc"
                      className="mb-1 block text-[11px] font-medium text-[var(--m3-text-secondary)]"
                    >
                      {tr('Description (optional)', 'توضیح کوتاه (اختیاری)')}
                    </label>
                    <input
                      id="add-user-new-group-desc"
                      type="text"
                      data-testid="add-user-new-group-desc"
                      value={newGroupDesc}
                      onChange={(e) => setNewGroupDesc(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateInlineGroup();
                        }
                      }}
                      placeholder={tr('Short team description', 'توضیح کوتاه درباره تیم')}
                      className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface)] px-3 py-1.5 text-xs outline-none focus:border-[var(--m3-primary)]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingGroupOpen(false);
                      setNewGroupName('');
                      setNewGroupDesc('');
                    }}
                    className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-[var(--m3-text-secondary)] hover:bg-[var(--m3-surface)]"
                  >
                    {tr('Cancel', 'انصراف')}
                  </button>
                  <button
                    type="button"
                    data-testid="add-user-create-group-btn"
                    onClick={handleCreateInlineGroup}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--m3-primary)] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--m3-primary-hover)]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{tr('Create & Select', 'ایجاد و انتخاب')}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="add-user-handle"
                  className="mb-1 block text-xs font-medium text-[var(--m3-text-secondary)]"
                >
                  {tr('Username handle', 'نام کاربری')}
                </label>
                <input
                  id="add-user-handle"
                  type="text"
                  dir="ltr"
                  value={formHandle}
                  onChange={(e) => setFormHandle(e.target.value)}
                  placeholder="auto-generated"
                  className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--m3-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="add-user-temp-password"
                  className="mb-1 block text-xs font-medium text-[var(--m3-text-secondary)]"
                >
                  {tr('Temporary password', 'رمز عبور موقت')}
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="add-user-temp-password"
                    type="text"
                    dir="ltr"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 font-mono text-xs outline-none focus:border-[var(--m3-primary)]"
                  />
                  <button
                    type="button"
                    onClick={generateTempPassword}
                    aria-label={tr('Generate temporary password', 'تولید تصادفی رمز عبور')}
                    className="shrink-0 rounded-xl border border-[var(--m3-outline)] px-2.5 text-xs hover:border-[var(--m3-primary)]"
                    title={tr('Generate', 'تولید تصادفی')}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>


            <div>
              <div className="mb-1.5 text-xs font-medium text-[var(--m3-text-secondary)]">
                {tr('Assign AI Rules (optional)', 'اختصاص قوانین AI (اختیاری)')}
              </div>
              <div className="space-y-1.5">
                {db.roles.filter((r) => r.active).map((role) => {
                  const checked = formAssignRoleIds.includes(role.id);
                  return (
                    <label
                      key={role.id}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--m3-outline-subtle)] px-3 py-2 text-xs hover:bg-[var(--m3-surface-low)]"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setFormAssignRoleIds((prev) =>
                              e.target.checked
                                ? [...prev, role.id]
                                : prev.filter((id) => id !== role.id)
                            )
                          }
                          className="accent-[var(--m3-primary)]"
                        />
                        <span className="font-medium">{loc(role.name)}</span>
                      </span>
                      <span className="text-[11px] text-[var(--m3-text-muted)]">
                        {formatNum(getRoleModels(db, role).length, lang, latinDigits)}{' '}
                        {tr('models', 'مدل')}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="add-user-notes"
                className="mb-1 block text-xs font-medium text-[var(--m3-text-secondary)]"
              >
                {tr('Notes', 'یادداشت')}
              </label>
              <textarea
                id="add-user-notes"
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs outline-none focus:border-[var(--m3-primary)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-[var(--m3-text-secondary)] hover:bg-[var(--m3-surface-low)]"
              >
                {tr('Cancel', 'انصراف')}
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--m3-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--m3-primary-hover)]"
              >
                {tr('Create user', 'ایجاد کاربر')}
              </button>
            </div>
          </form>
        )}
      </Drawer>

      {/* Custom Attributes Drawer */}
      <Drawer
        open={attrOpen}
        onClose={() => setAttrOpen(false)}
        title={tr('Custom User Attributes', 'فیلدهای سفارشی کاربر')}
        subtitle={tr(
          'Define fields such as Department, Cost Center, or Clearance. These can also be used for Rule assignment conditions.',
          'فیلدهایی مانند واحد سازمانی یا مرکز هزینه تعریف کنید؛ در شروط اختصاص قانون نیز قابل استفاده‌اند.'
        )}
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newAttrLabel}
              onChange={(e) => setNewAttrLabel(e.target.value)}
              placeholder={tr('e.g. Clearance Level', 'مثلاً سطح محرمانگی')}
              className="flex-1 rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs outline-none focus:border-[var(--m3-primary)]"
            />
            <button
              type="button"
              onClick={() => {
                const label = newAttrLabel.trim();
                if (!label) return;
                const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '_') || `attr_${Date.now()}`;
                updateDb((prev) => ({
                  ...prev,
                  attributes: [...prev.attributes, { id, label }],
                }));
                setNewAttrLabel('');
                showToast(tr('Attribute added', 'فیلد اضافه شد'));
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--m3-primary)] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              {tr('Add', 'افزودن')}
            </button>
          </div>
          <div className="divide-y divide-[var(--m3-outline-subtle)] rounded-xl border border-[var(--m3-outline-subtle)]">
            {db.attributes.map((attr) => (
              <div key={attr.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                <div>
                  <div className="font-medium text-[var(--m3-text)]">{attr.label}</div>
                  <div className="font-mono text-[11px] text-[var(--m3-text-muted)] ltr-isolate">
                    {attr.id}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateDb((prev) => ({
                      ...prev,
                      attributes: prev.attributes.filter((a) => a.id !== attr.id),
                    }))
                  }
                  className="rounded-lg p-1.5 text-[var(--m3-text-muted)] hover:bg-[var(--m3-error-bg)] hover:text-[var(--m3-error)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </Drawer>

      {/* Bulk Assign Role Drawer */}
      <Drawer
        open={bulkRoleOpen}
        onClose={() => setBulkRoleOpen(false)}
        title={tr('Assign AI Rule to Selected Users', 'اختصاص قانون AI به کاربران انتخاب‌شده')}
        footer={
          <>
            <button
              type="button"
              onClick={() => setBulkRoleOpen(false)}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[var(--m3-text-secondary)]"
            >
              {tr('Cancel', 'انصراف')}
            </button>
            <button
              type="button"
              onClick={handleBulkAssignRole}
              className="rounded-xl bg-[var(--m3-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              {tr('Assign Rule', 'اختصاص قانون')}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-[var(--m3-text-secondary)]">
            <UsersIcon className="h-4 w-4" />
            <span>
              {formatNum(selectedIds.length, lang, latinDigits)} {tr('users selected', 'کاربر انتخاب‌شده')}
            </span>
          </div>
          <div className="space-y-2">
            {db.roles.map((r) => (
              <label
                key={r.id}
                className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-xs ${
                  bulkTargetRoleId === r.id
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-primary-container)]/40'
                    : 'border-[var(--m3-outline-subtle)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="bulkRole"
                    checked={bulkTargetRoleId === r.id}
                    onChange={() => setBulkTargetRoleId(r.id)}
                    className="accent-[var(--m3-primary)]"
                  />
                  <span className="font-semibold">{loc(r.name)}</span>
                </span>
                <span className="text-[var(--m3-text-muted)]">
                  {formatNum(getRoleModels(db, r).length, lang, latinDigits)} {tr('models', 'مدل')}
                </span>
              </label>
            ))}
          </div>
        </div>
      </Drawer>

      {/* Delete Confirm */}
      <ConfirmModal
        open={Boolean(deleteTargetIds)}
        title={tr('Delete selected user(s)?', 'حذف کاربران انتخاب‌شده؟')}
        impact={tr(
          'All personal API keys and rule memberships belonging to these users will be permanently revoked.',
          'تمامی کلیدهای شخصی API و عضویت‌های قانون این کاربران به طور دائم لغو خواهد شد.'
        )}
        description={tr(
          'Usage history and audit logs remain intact for compliance.',
          'تاریخچهٔ مصرف و گزارش رویدادها برای حسابرسی حفظ می‌شود.'
        )}
        confirmLabel={tr('Delete permanently', 'حذف دائم')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTargetIds(null)}
      />
    </div>
  );
};
