'use client';

import React, { useRef, useState } from 'react';
import { z } from 'zod';
import {
  ArrowRight,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { BrandMark, SegmentedControl } from '@ds/index.ts';
import { useFocusTrap } from '@shared/index.ts';
import { useWorkspace } from '@features/workspace';
import { DEMO_PASSWORD } from '@features/workspace';
import { ACCOUNT_ROLE_LABELS } from '@features/workspace';
import type { AuditEvent, SsoProviderId } from '@features/workspace';

const passwordLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const forcePasswordSchema = z
  .object({
    nextPw: z.string().min(8),
    confirmPw: z.string().min(1),
  })
  .refine((data) => data.nextPw === data.confirmPw, {
    path: ['confirmPw'],
    message: 'mismatch',
  });

const IDP_META: Record<
  SsoProviderId,
  {
    name: string;
    shortName: string;
    protocol: string;
    authMethod: AuditEvent['auth'];
  }
> = {
  keycloak: {
    name: 'Keycloak',
    shortName: 'Keycloak',
    protocol: 'OIDC · PKCE',
    authMethod: 'keycloak',
  },
  oidc: {
    name: 'OpenID Connect (OIDC)',
    shortName: 'OIDC',
    protocol: 'OIDC · PKCE',
    authMethod: 'oidc',
  },
  saml: {
    name: 'SAML 2.0',
    shortName: 'SAML 2.0',
    protocol: 'SAML 2.0',
    authMethod: 'saml',
  },
  okta: {
    name: 'Okta',
    shortName: 'Okta',
    protocol: 'OIDC · PKCE',
    authMethod: 'oidc',
  },
  entra: {
    name: 'Microsoft Entra ID',
    shortName: 'Entra ID',
    protocol: 'OIDC · PKCE',
    authMethod: 'oidc',
  },
  authentik: {
    name: 'Authentik',
    shortName: 'Authentik',
    protocol: 'OIDC · PKCE',
    authMethod: 'oidc',
  },
};

export const AuthPage: React.FC = () => {
  const { db, login, lang, toggleLang, theme, toggleTheme, tr, loc } = useWorkspace();
  const configuredProvider: SsoProviderId = db.settings.ssoProvider || 'keycloak';

  const [email, setEmail] = useState('admin@onprem.example');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [ssoEmail, setSsoEmail] = useState('admin@onprem.example');
  const [selectedProvider, setSelectedProvider] = useState<SsoProviderId>(configuredProvider);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSsoPicker, setShowSsoPicker] = useState(false);

  const demoAccounts = db.users.filter((u) => u.active && ['admin', 'parham', 'sara', 'nima'].includes(u.id));
  const orgSsoEnabled = db.settings.oidc || db.settings.emailOAuth;
  const activeMeta = IDP_META[selectedProvider] || IDP_META.keycloak;

  const quickProtocols: SsoProviderId[] = Array.from(
    new Set<SsoProviderId>([configuredProvider, 'keycloak', 'oidc', 'saml'])
  ).slice(0, 3);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    const parsed = passwordLoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'email' && !nextErrors.email) {
          nextErrors.email = tr(
            'Enter a valid organization email address.',
            'یک ایمیل سازمانی معتبر وارد کنید.'
          );
        }
        if (field === 'password' && !nextErrors.password) {
          nextErrors.password = tr(
            'Password is required.',
            'وارد کردن رمز عبور الزامی است.'
          );
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const res = await login(parsed.data.email, parsed.data.password, 'password');
      if (!res.ok) setError(res.error || tr('Sign-in failed', 'ورود ناموفق بود'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOrgSsoSignIn = async (targetEmail?: string, providerOverride?: SsoProviderId) => {
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    try {
      const prov = providerOverride || selectedProvider;
      const meta = IDP_META[prov] || IDP_META.keycloak;
      const resolvedEmail = (targetEmail || ssoEmail || email).trim();
      const method: AuditEvent['auth'] = db.settings.oidc ? meta.authMethod : 'emailOAuth';
      const res = await login(resolvedEmail, '', method);
      if (!res.ok) {
        setError(
          res.error ||
            tr(
              'Organizational SSO account not found or access revoked.',
              'حساب ورود سازمانی پیدا نشد یا دسترسی آن غیرفعال است.'
            )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="apple-app-canvas relative flex min-h-screen flex-col justify-between overflow-x-clip px-4 py-6 text-[var(--apple-text)]">
      {/* Top Utility Bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[var(--apple-separator-strong)] bg-gradient-to-b from-[#3A3D45] to-[#17181C] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition-transform duration-200 hover:scale-105">
            <BrandMark className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-[15px] font-semibold tracking-tight">{db.settings.siteName}</div>
            <div className="text-[11px] text-[var(--apple-text-muted)]">
              {tr('Version 1.3 · Enterprise AI Control Plane', 'نسخه ۱.۳ · سامانه مدیریت هوش مصنوعی')}
            </div>
          </div>
        </div>
        <div className="apple-glass-pill flex items-center gap-0.5 rounded-full p-1">
          <button
            type="button"
            onClick={toggleLang}
            className="apple-toolbar-btn h-8 w-8 text-[var(--apple-text)]"
            aria-label={tr('Switch language', 'تغییر زبان')}
            title={lang === 'en' ? 'تغییر به فارسی' : 'Switch to English'}
          >
            <Globe className="h-4 w-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="apple-toolbar-btn h-8 w-8 text-[var(--apple-text)]"
            aria-label={tr('Toggle theme', 'تغییر تم')}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
          </button>
        </div>
      </div>

      {/* Center Auth Card */}
      <div className="relative z-10 mx-auto my-8 w-full max-w-md apple-stagger">
        {db.settings.announcement && (
          <div className="mb-4 rounded-[16px] border border-[var(--apple-blue-border)] bg-[var(--apple-blue-tint)] px-4 py-3 text-xs font-medium text-[var(--apple-blue-text-on-tint)] dark:text-[#66B2FF]">
            {db.settings.announcement}
          </div>
        )}

        <div className="m3-card !rounded-[22px] p-7">
          <h1 className="font-display text-[24px] font-bold tracking-[-0.025em]">
            {tr('Sign in to your workspace', 'ورود به سامانه')}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[var(--apple-text-secondary)]">
            {tr(
              'Authenticate via Keycloak, OIDC / SAML 2.0 SSO, or your organization credentials.',
              'از طریق Keycloak، ورود سازمانی OIDC / SAML 2.0 یا ایمیل و رمز عبور وارد شوید.'
            )}
          </p>

          {/* Primary Keycloak / Standard SSO Auth */}
          {orgSsoEnabled && (
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                data-testid="keycloak-sso-btn"
                onClick={() => {
                  if (!showSsoPicker) {
                    setShowSsoPicker(true);
                  } else {
                    handleOrgSsoSignIn();
                  }
                }}
                className="m3-btn-filled flex w-full items-center justify-center gap-2 py-3 text-sm font-semibold"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {tr(
                    `Sign in with ${activeMeta.name}`,
                    `ورود با ${activeMeta.name}`
                  )}
                </span>
              </button>

              {/* Standard IdP Protocol Morphing Segmented Selector (Keycloak / OIDC / SAML 2.0) */}
              <SegmentedControl
                fullWidth
                size="sm"
                ariaLabel={tr('Identity provider protocol', 'پروتکل ورود سازمانی')}
                value={selectedProvider}
                onChange={(pid) => {
                  setSelectedProvider(pid);
                  setShowSsoPicker(true);
                }}
                options={quickProtocols.map((pid) => ({
                  id: pid,
                  label: IDP_META[pid].shortName,
                }))}
              />

              {showSsoPicker && (
                <div
                  data-testid="sso-handoff-panel"
                  className="apple-popover-enter space-y-3 rounded-2xl border border-[var(--m3-primary)]/30 bg-[var(--m3-surface-low)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--m3-primary)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{activeMeta.name}</span>
                      <span className="rounded bg-[var(--m3-primary-container)] px-1.5 py-0.5 font-mono text-[10px]">
                        {activeMeta.protocol}
                      </span>
                    </span>
                    {selectedProvider === 'keycloak' && (
                      <span className="font-mono text-[10.5px] text-[var(--m3-text-muted)] ltr-isolate">
                        realm: {db.settings.keycloakRealm || 'enterprise'}
                      </span>
                    )}
                  </div>

                  <div className="truncate rounded-lg bg-[var(--m3-surface)] px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--m3-text-muted)] ltr-isolate">
                    {selectedProvider === 'saml'
                      ? db.settings.samlMetadataUrl ||
                        'https://auth.onprem.example/realms/enterprise/protocol/saml/descriptor'
                      : db.settings.issuer || 'https://auth.onprem.example/realms/enterprise'}
                    {' · '}
                    client: {db.settings.oidcClient || 'onprem-ai-control-plane'}
                  </div>

                  <div>
                    <label
                      htmlFor="sso-account-select"
                      className="mb-1 block text-[11px] font-medium text-[var(--m3-text-secondary)]"
                    >
                      {tr('Select organization account', 'انتخاب حساب سازمانی')}
                    </label>
                    <select
                      id="sso-account-select"
                      aria-label={tr('Select organization account', 'انتخاب حساب سازمانی')}
                      value={ssoEmail}
                      onChange={(e) => setSsoEmail(e.target.value)}
                      className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface)] px-3 py-2 text-xs font-medium outline-none focus:border-[var(--m3-primary)]"
                    >
                      {db.users
                        .filter((u) => u.active)
                        .map((u) => (
                          <option key={u.id} value={u.email}>
                            {loc(u.name)} · {u.email} ({loc(ACCOUNT_ROLE_LABELS[u.role])})
                          </option>
                        ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    data-testid="sso-continue-btn"
                    disabled={isSubmitting}
                    onClick={() => {
                      void handleOrgSsoSignIn(ssoEmail, selectedProvider);
                    }}
                    className="m3-btn-tonal flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>
                      {tr(`Continue with ${activeMeta.shortName}`, `ادامه با ${activeMeta.shortName}`)}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </button>
                </div>
              )}

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[var(--m3-outline-subtle)]" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-[var(--m3-surface)] px-3 text-[11px] text-[var(--m3-text-muted)]">
                    {tr('or sign in with email & password', 'یا ورود با ایمیل و رمز عبور')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {db.settings.password && (
            <form onSubmit={handleSubmit} noValidate className="mt-2 space-y-4">
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-medium text-[var(--m3-text-secondary)]"
                >
                  {tr('Work email', 'ایمیل سازمانی')}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--m3-text-muted)]" />
                  <input
                    id="auth-email"
                    type="email"
                    dir="ltr"
                    required
                    aria-invalid={fieldErrors.email ? 'true' : undefined}
                    aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] py-2.5 ps-10 pe-3.5 text-sm outline-none transition-colors focus:border-[var(--m3-primary)] focus:bg-[var(--m3-surface)]"
                  />
                </div>
                {fieldErrors.email && (
                  <p id="auth-email-error" className="mt-1 text-xs font-medium text-[var(--m3-error)]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-xs font-medium text-[var(--m3-text-secondary)]"
                >
                  {tr('Password', 'رمز عبور')}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--m3-text-muted)]" />
                  <input
                    id="auth-password"
                    type="password"
                    dir="ltr"
                    required
                    aria-invalid={fieldErrors.password ? 'true' : undefined}
                    aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] py-2.5 ps-10 pe-3.5 text-sm outline-none transition-colors focus:border-[var(--m3-primary)] focus:bg-[var(--m3-surface)]"
                  />
                </div>
                {fieldErrors.password && (
                  <p id="auth-password-error" className="mt-1 text-xs font-medium text-[var(--m3-error)]">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-[var(--m3-error-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--m3-error)]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="m3-btn-outlined flex w-full items-center justify-center gap-2 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{tr('Sign in with Password', 'ورود با رمز عبور')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </form>
          )}

          {/* Quick Demo Role Switcher */}
          <div className="mt-6 border-t border-[var(--apple-separator)] pt-5">
            <div className="mb-2.5 text-[11px] font-semibold tracking-wide text-[var(--apple-text-muted)]">
              {tr(`Quick Demo Accounts (${activeMeta.shortName})`, `ورود سریع حساب‌های دمو (${activeMeta.shortName})`)}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {demoAccounts.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setEmail(u.email);
                    setPassword(DEMO_PASSWORD);
                    setSsoEmail(u.email);
                    void handleOrgSsoSignIn(u.email, selectedProvider);
                  }}
                  className="apple-interactive-glow flex flex-col items-start rounded-[14px] border border-[var(--apple-separator)] bg-[var(--apple-surface-secondary)] px-3.5 py-2.5 text-start hover:border-[var(--apple-blue)]/45 hover:bg-[var(--apple-blue-tint)]"
                >
                  <span className="text-xs font-semibold text-[var(--apple-text)]">{loc(u.name)}</span>
                  <span className="text-[11px] text-[var(--apple-text-muted)]">
                    {loc(ACCOUNT_ROLE_LABELS[u.role])}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="relative z-10 text-center text-[11px] text-[var(--m3-text-muted)]">
        {tr(
          `Private enterprise gateway · v1.3 · ${activeMeta.name} SSO enabled`,
          `درگاه خصوصی سازمانی · نسخه ۱.۳ · ورود سازمانی ${activeMeta.name} فعال`
        )}
      </footer>
    </div>
  );
};

export const ForcePasswordChangeModal: React.FC = () => {
  const { completePasswordChange, tr } = useWorkspace();
  const [nextPw, setNextPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap({
    open: true,
    containerRef: dialogRef,
    onEscape: () => {
      // Mandatory password rotation modal cannot be dismissed via Escape
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = forcePasswordSchema.safeParse({ nextPw, confirmPw });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      if (firstIssue?.path[0] === 'nextPw') {
        setErr(tr('Password must be at least 8 characters.', 'رمز عبور باید حداقل ۸ کاراکتر باشد.'));
      } else {
        setErr(tr('Passwords do not match.', 'رمزهای عبور یکسان نیستند.'));
      }
      return;
    }
    setErr(null);
    completePasswordChange(parsed.data.nextPw);
  };

  return (
    <div className="apple-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/38 p-4 backdrop-blur-[5px]">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="force-password-title"
        tabIndex={-1}
        className="apple-glass-popover apple-alert-enter w-full max-w-md rounded-[26px] p-7 outline-none"
      >
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--apple-blue-tint)] text-[var(--apple-blue)]">
          <KeyRound className="h-5 w-5" />
        </div>
        <h2 id="force-password-title" className="font-display text-lg font-bold">
          {tr('Set your permanent password', 'تعیین رمز عبور دائمی')}
        </h2>
        <p className="mt-1 text-xs text-[var(--m3-text-secondary)]">
          {tr(
            'Your account was provisioned with a temporary password. Choose a new password to continue.',
            'حساب شما با رمز عبور موقت ایجاد شده است. برای ادامه یک رمز عبور جدید تعیین کنید.'
          )}
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="force-next-password"
              className="mb-1 block text-xs font-medium text-[var(--m3-text-secondary)]"
            >
              {tr('New password', 'رمز عبور جدید')}
            </label>
            <input
              id="force-next-password"
              type="password"
              dir="ltr"
              required
              aria-invalid={err ? 'true' : undefined}
              aria-describedby={err ? 'force-password-error' : undefined}
              value={nextPw}
              onChange={(e) => setNextPw(e.target.value)}
              className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--m3-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="force-confirm-password"
              className="mb-1 block text-xs font-medium text-[var(--m3-text-secondary)]"
            >
              {tr('Confirm new password', 'تکرار رمز عبور جدید')}
            </label>
            <input
              id="force-confirm-password"
              type="password"
              dir="ltr"
              required
              aria-invalid={err ? 'true' : undefined}
              aria-describedby={err ? 'force-password-error' : undefined}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              className="w-full rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface-low)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--m3-primary)]"
            />
          </div>
          {err && (
            <div
              id="force-password-error"
              role="alert"
              className="rounded-xl bg-[var(--m3-error-bg)] px-3 py-2 text-xs text-[var(--m3-error)]"
            >
              {err}
            </div>
          )}
          <button
            type="submit"
            className="m3-btn-filled w-full py-2.5 text-sm font-semibold"
          >
            {tr('Update password & continue', 'ذخیره رمز عبور و ادامه')}
          </button>
        </form>
      </div>
    </div>
  );
};
