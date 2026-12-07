'use client';

import React, { useState } from 'react';
import { z } from 'zod';
import { PageHeader, Switch } from '@ds/index.ts';
import { Building2, Lock } from 'lucide-react';
import { ACCOUNT_ROLE_LABELS, DEMO_PASSWORD, useWorkspace } from '@features/workspace';

const displayNameSchema = z.object({
  displayName: z.string().trim().min(1),
});

const changePasswordSchema = z.object({
  curPw: z.string().min(1),
  newPw: z.string().min(8),
});

export const ProfilePage: React.FC = () => {
  const {
    db,
    dataSourceMode,
    updateDb,
    completePasswordChange,
    currentUser,
    showToast,
    lang,
    latinDigits,
    setLatinDigits,
    tr,
    loc,
  } = useWorkspace();

  const [displayName, setDisplayName] = useState(currentUser ? loc(currentUser.name) : '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwErrors, setPwErrors] = useState<{ curPw?: string; newPw?: string }>({});

  if (!currentUser) return null;
  const group = db.groups.find((g) => g.id === currentUser.groupId);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = displayNameSchema.safeParse({ displayName });
    if (!parsed.success) {
      setNameError(tr('Display name is required.', 'وارد کردن نام نمایشی الزامی است.'));
      return;
    }
    setNameError(null);
    const trimmed = parsed.data.displayName;
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              name: Array.isArray(u.name)
                ? lang === 'fa'
                  ? [u.name[0], trimmed]
                  : [trimmed, u.name[1]]
                : trimmed,
            }
          : u
      ),
    }));
    showToast(tr('Profile updated', 'پروفایل به‌روزرسانی شد'));
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = changePasswordSchema.safeParse({ curPw, newPw });
    if (!parsed.success) {
      const nextErrs: { curPw?: string; newPw?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === 'curPw' && !nextErrs.curPw) {
          nextErrs.curPw = tr('Current password is required.', 'وارد کردن رمز فعلی الزامی است.');
        }
        if (issue.path[0] === 'newPw' && !nextErrs.newPw) {
          nextErrs.newPw = tr(
            'New password must be at least 8 characters.',
            'رمز جدید باید حداقل ۸ کاراکتر باشد.'
          );
        }
      }
      setPwErrors(nextErrs);
      return;
    }

    const expectedCurrentPassword = currentUser.password || DEMO_PASSWORD;
    if (dataSourceMode === 'mock' && parsed.data.curPw !== expectedCurrentPassword) {
      const msg = tr('Current password is incorrect.', 'رمز عبور فعلی اشتباه است.');
      setPwErrors({ curPw: msg });
      showToast(msg, { problem: true });
      return;
    }

    setPwErrors({});
    completePasswordChange(parsed.data.newPw);
    setCurPw('');
    setNewPw('');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={tr('My Account', 'حساب من')}
        subtitle={`${currentUser.email} · ${loc(ACCOUNT_ROLE_LABELS[currentUser.role])} · ${loc(group?.name)}`}
      />

      {/* Profile Identity */}
      <form
        onSubmit={handleSaveName}
        noValidate
        className="m3-card p-6 space-y-4"
      >
        <h2 className="text-sm font-semibold">{tr('Profile & Display', 'پروفایل و نمایش')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-display-name"
              className="mb-1 block text-xs text-[var(--m3-text-secondary)]"
            >
              {tr('Display Name', 'نام نمایشی')}
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              aria-invalid={nameError ? 'true' : undefined}
              aria-describedby={nameError ? 'profile-display-name-error' : undefined}
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (nameError) setNameError(null);
              }}
              className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs"
            />
            {nameError && (
              <p id="profile-display-name-error" role="alert" className="mt-1 text-xs text-[var(--m3-error)]">
                {nameError}
              </p>
            )}
          </div>
          <div>
            <span className="mb-1 block text-xs text-[var(--m3-text-secondary)]">
              {tr('Assigned Group', 'گروه سازمانی')}
            </span>
            <div className="rounded-xl border border-[var(--m3-outline-subtle)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs text-[var(--m3-text-secondary)]">
              {loc(group?.name) || '–'}
            </div>
          </div>
        </div>

        {lang === 'fa' && (
          <div className="flex items-center justify-between rounded-xl border border-[var(--m3-outline-subtle)] bg-[var(--m3-surface-low)] px-3.5 py-2.5 text-xs">
            <span>{tr('Use Latin digits (0-9) in Persian UI', 'نمایش اعداد لاتین (0-9) در رابط فارسی')}</span>
            <Switch
              checked={latinDigits}
              onChange={setLatinDigits}
              ariaLabel={tr('Use Latin digits', 'نمایش اعداد لاتین')}
            />
          </div>
        )}

        <button
          type="submit"
          className="m3-btn-filled px-4 py-2 text-xs font-semibold"
        >
          {tr('Save Profile', 'ذخیره پروفایل')}
        </button>
      </form>

      {/* Organizational SSO Status */}
      <div className="m3-card p-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Building2 className="h-4 w-4 text-[var(--m3-primary)]" />
            <div>
              <div className="text-xs font-semibold">
                {tr('Organizational Single Sign-On (SSO)', 'ورود سازمانی یکپارچه (SSO)')}
              </div>
              <div className="text-[11px] text-[var(--m3-text-muted)] ltr-isolate">
                {db.settings.issuer || 'https://sso.onprem.example'} · {currentUser.email}
              </div>
            </div>
          </div>
          <span
            className={`text-xs font-semibold ${
              currentUser.oidcLinked !== false ? 'text-[var(--m3-success)]' : 'text-[var(--m3-text-muted)]'
            }`}
          >
            {currentUser.oidcLinked !== false ? tr('Connected', 'متصل') : tr('Local account', 'حساب محلی')}
          </span>
        </div>
      </div>

      {/* Password Update */}
      <form
        onSubmit={handleChangePassword}
        noValidate
        className="m3-card p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Lock className="h-4 w-4 text-[var(--m3-primary)]" />
          <span>{tr('Change Password', 'تغییر رمز عبور')}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="profile-current-password"
              className="mb-1 block text-xs text-[var(--m3-text-secondary)]"
            >
              {tr('Current Password', 'رمز عبور فعلی')}
            </label>
            <input
              id="profile-current-password"
              type="password"
              dir="ltr"
              required
              aria-invalid={pwErrors.curPw ? 'true' : undefined}
              aria-describedby={pwErrors.curPw ? 'profile-current-password-error' : undefined}
              value={curPw}
              onChange={(e) => {
                setCurPw(e.target.value);
                if (pwErrors.curPw) setPwErrors((prev) => ({ ...prev, curPw: undefined }));
              }}
              className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs"
            />
            {pwErrors.curPw && (
              <p id="profile-current-password-error" role="alert" className="mt-1 text-xs text-[var(--m3-error)]">
                {pwErrors.curPw}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="profile-new-password"
              className="mb-1 block text-xs text-[var(--m3-text-secondary)]"
            >
              {tr('New Password', 'رمز عبور جدید')}
            </label>
            <input
              id="profile-new-password"
              type="password"
              dir="ltr"
              required
              aria-invalid={pwErrors.newPw ? 'true' : undefined}
              aria-describedby={pwErrors.newPw ? 'profile-new-password-error' : undefined}
              value={newPw}
              onChange={(e) => {
                setNewPw(e.target.value);
                if (pwErrors.newPw) setPwErrors((prev) => ({ ...prev, newPw: undefined }));
              }}
              className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3 py-2 text-xs"
            />
            {pwErrors.newPw && (
              <p id="profile-new-password-error" role="alert" className="mt-1 text-xs text-[var(--m3-error)]">
                {pwErrors.newPw}
              </p>
            )}
          </div>
        </div>
        <button
          type="submit"
          className="m3-btn-tonal px-4 py-2 text-xs font-semibold"
        >
          {tr('Update Password', 'تغییر رمز عبور')}
        </button>
      </form>
    </div>
  );
};
