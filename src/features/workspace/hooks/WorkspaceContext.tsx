'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  LANG_COOKIE_NAME,
  LATIN_DIGITS_COOKIE_NAME,
  logger,
  normalizeUnknownError,
  THEME_COOKIE_NAME,
  type AppError,
} from '@core/index.ts';
import { ServerTimeProvider } from '@shared/index.ts';
import type { ToastNotice } from '@ds/index.ts';
import { pickText, t } from '../domain/i18n.ts';
import { createSeedDatabase } from '../domain/seed.ts';
import type {
  AppDatabase,
  AuditEvent,
  Lang,
  LocalizedText,
  RouteName,
  RouteState,
  Theme,
  User,
} from '../domain/types.ts';
import { useMockStore, useRepositories } from '../data/RepositoryContext.tsx';
import {
  buildRouteHref,
  parseRouteFromPathname,
  parseRouteFromSearch,
  serializeRouteToSearch,
} from '../router/routeSchema.ts';
import {
  useResetWorkspaceMutation,
  useSaveWorkspaceMutation,
  useWorkspaceSnapshotQuery,
} from './useWorkspaceQueries.ts';

const PREF_STORAGE_PREFIX = 'onprem.m3.v5.';
const PREF_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export type ToastItem = ToastNotice;

export interface WorkspaceNavigationAdapter {
  pathname: string;
  push: (href: string) => void;
  refresh?: () => void;
}

export interface WorkspaceContextValue {
  db: AppDatabase;
  serverNow: number;
  isLoadingSnapshot: boolean;
  snapshotError: AppError | null;
  refetchSnapshot: () => void;
  dataSourceMode: 'mock' | 'api';
  updateDb: (updater: (prev: AppDatabase) => AppDatabase) => void;
  resetDemo: () => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  latinDigits: boolean;
  setLatinDigits: (v: boolean) => void;
  currentUser: User | null;
  isAdmin: boolean;
  isManagerOrAdmin: boolean;
  route: RouteState;
  navigate: (page: RouteName, id?: string, tab?: string) => void;
  login: (
    email: string,
    password: string,
    method?: AuditEvent['auth']
  ) => Promise<{ ok: boolean; error?: string; user?: User }>;
  completePasswordChange: (newPassword: string) => void;
  logout: () => void;
  toasts: ToastItem[];
  showToast: (message: string, opts?: { problem?: boolean; undo?: () => void }) => void;
  dismissToast: (id: string) => void;
  addAudit: (
    action: string,
    summary: LocalizedText,
    opts?: {
      method?: AuditEvent['method'];
      result?: AuditEvent['result'];
      auth?: AuditEvent['auth'];
      targetUserId?: string;
      emailOverride?: string;
    }
  ) => void;
  copyToClipboard: (text: string, successMessage?: string) => void;
  downloadFile: (filename: string, content: string, mimeType: string) => void;
  downloadStandaloneHtml: () => Promise<void>;
  isAppRouterManaged: boolean;
  tr: (en: string, fa: string) => string;
  loc: (value: LocalizedText | undefined | null) => string;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function writeUiPref(key: 'lang' | 'theme' | 'latinDigits', value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREF_STORAGE_PREFIX + key, value);
  } catch {
    // Ignore restricted storage environments
  }
  try {
    const cookieName =
      key === 'lang'
        ? LANG_COOKIE_NAME
        : key === 'theme'
        ? THEME_COOKIE_NAME
        : LATIN_DIGITS_COOKIE_NAME;
    document.cookie = `${cookieName}=${encodeURIComponent(value)}; path=/; max-age=${PREF_COOKIE_MAX_AGE}; samesite=lax`;
  } catch {
    // Ignore cookie errors in opaque environments
  }
}

export interface WorkspaceProviderProps {
  children: React.ReactNode;
  initialUserId?: string | null;
  initialSnapshot?: AppDatabase;
  initialServerNow?: number;
  initialLang?: Lang;
  initialTheme?: Theme;
  initialLatinDigits?: boolean;
  navigationAdapter?: WorkspaceNavigationAdapter;
  syncServerSession?: boolean;
}

export const WorkspaceProvider: React.FC<WorkspaceProviderProps> = ({
  children,
  initialUserId,
  initialSnapshot: providedInitialSnapshot,
  initialServerNow,
  initialLang = 'en',
  initialTheme = 'light',
  initialLatinDigits = false,
  navigationAdapter,
  syncServerSession = false,
}) => {
  const repositories = useRepositories();
  const mockStore = useMockStore();
  const [serverNow] = useState<number>(() => initialServerNow ?? Date.now());

  const initialSnapshot = useMemo<AppDatabase | undefined>(() => {
    if (providedInitialSnapshot) return providedInitialSnapshot;
    if (repositories.mode === 'mock' && mockStore && mockStore.getSimulationMode() === 'normal') {
      return mockStore.getDb();
    }
    return undefined;
  }, [providedInitialSnapshot, repositories.mode, mockStore]);

  const snapshotQuery = useWorkspaceSnapshotQuery(initialSnapshot);
  const saveMutation = useSaveWorkspaceMutation();
  const resetMutation = useResetWorkspaceMutation();

  const fallbackDb = useMemo(() => createSeedDatabase(serverNow), [serverNow]);
  const db = snapshotQuery.data ?? fallbackDb;
  const dbRef = useRef<AppDatabase>(db);
  useEffect(() => {
    dbRef.current = db;
  }, [db]);

  // Post-hydration restore of saved demo workspace backup (zero SSR mismatch)
  const hasHydratedStorageRef = useRef(false);
  useEffect(() => {
    if (hasHydratedStorageRef.current) return;
    hasHydratedStorageRef.current = true;
    if (repositories.mode !== 'mock' || !mockStore) return;
    const restored = mockStore.hydrateFromStorage(Date.now());
    if (restored) {
      saveMutation.mutate(restored);
    }
  }, [repositories.mode, mockStore, saveMutation]);

  const [lang, setLangState] = useState<Lang>(initialLang);
  const [theme, setThemeState] = useState<Theme>(initialTheme);
  const [latinDigits, setLatinDigitsState] = useState<boolean>(initialLatinDigits);

  // In-memory session state (HttpOnly cookie is authoritative on server DAL)
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    if (initialUserId !== undefined) return initialUserId;
    return mockStore ? mockStore.getActiveUserId() : 'admin';
  });
  const [prevInitialUserId, setPrevInitialUserId] = useState<string | null | undefined>(
    initialUserId
  );

  // Keep client currentUserId synchronized if server layout updates initialUserId across transitions
  if (initialUserId !== prevInitialUserId) {
    setPrevInitialUserId(initialUserId);
    if (initialUserId !== undefined) {
      setCurrentUserId(initialUserId);
    }
  }

  const [fallbackRoute, setFallbackRoute] = useState<RouteState>(() => {
    if (navigationAdapter) {
      return parseRouteFromPathname(navigationAdapter.pathname);
    }
    if (typeof window === 'undefined') return { page: 'dashboard' };
    return parseRouteFromSearch(window.location.search);
  });

  const route = useMemo<RouteState>(() => {
    if (navigationAdapter) {
      return parseRouteFromPathname(navigationAdapter.pathname);
    }
    return fallbackRoute;
  }, [navigationAdapter, fallbackRoute]);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    writeUiPref('lang', lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    writeUiPref('theme', theme);
  }, [theme]);

  useEffect(() => {
    writeUiPref('latinDigits', latinDigits ? '1' : '0');
  }, [latinDigits]);

  // Keep route synced with browser history when running in standalone test harness (no Next router)
  useEffect(() => {
    if (navigationAdapter) return;
    const onPopState = () => {
      setFallbackRoute(parseRouteFromSearch(window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [navigationAdapter]);

  // In live API mode, hydrate authenticated user from AuthRepository (/auth/me)
  useEffect(() => {
    if (repositories.mode !== 'api') return;
    const controller = new AbortController();
    repositories.auth
      .getCurrentUser(controller.signal)
      .then((user) => {
        setCurrentUserId(user ? user.id : null);
      })
      .catch((error: unknown) => {
        const normalized = normalizeUnknownError(error);
        logger.warn('auth.hydrate_failed', { code: normalized.code, message: normalized.message });
      });
    return () => controller.abort();
  }, [repositories]);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === currentUserId && u.active) ?? null,
    [db.users, currentUserId]
  );

  const isAdmin = currentUser?.role === 'admin';
  const isManagerOrAdmin = currentUser?.role === 'admin' || currentUser?.role === 'manager';

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const toggleLang = useCallback(() => setLangState((prev) => (prev === 'en' ? 'fa' : 'en')), []);
  const setTheme = useCallback((next: Theme) => setThemeState(next), []);
  const toggleTheme = useCallback(
    () => setThemeState((prev) => (prev === 'light' ? 'dark' : 'light')),
    []
  );
  const setLatinDigits = useCallback((v: boolean) => setLatinDigitsState(v), []);

  const dismissToast = useCallback((id: string) => {
    const existing = toastTimersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, opts?: { problem?: boolean; undo?: () => void }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, ...opts }]);
      const timer = setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, opts?.undo ? 6500 : 4200);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  const updateDb = useCallback(
    (updater: (prev: AppDatabase) => AppDatabase) => {
      const next = updater(dbRef.current);
      dbRef.current = next;
      saveMutation.mutate(next);
    },
    [saveMutation]
  );

  const addAudit = useCallback(
    (
      action: string,
      summary: LocalizedText,
      opts?: {
        method?: AuditEvent['method'];
        result?: AuditEvent['result'];
        auth?: AuditEvent['auth'];
        targetUserId?: string;
        emailOverride?: string;
      }
    ) => {
      updateDb((prev) => {
        const actor = prev.users.find((u) => u.id === currentUserId);
        const now = Date.now();
        const event: AuditEvent = {
          id: `evt-${now}-${Math.random().toString(36).slice(2, 6)}`,
          time: now,
          actor: actor?.id ?? null,
          email: opts?.emailOverride ?? actor?.email ?? 'system@onprem.example',
          targetUserId: opts?.targetUserId,
          action,
          summary,
          method: opts?.method ?? 'PATCH',
          auth: opts?.auth ?? 'oidc',
          result: opts?.result ?? 'success',
          duration: 12 + Math.floor(Math.random() * 28),
          ip: '192.0.2.12',
        };
        return { ...prev, audit: [event, ...prev.audit] };
      });
    },
    [currentUserId, updateDb]
  );

  const navigate = useCallback(
    (page: RouteName, id?: string, tab?: string) => {
      const nextRoute: RouteState = { page, id, tab };
      if (navigationAdapter) {
        navigationAdapter.push(buildRouteHref(page, id, tab));
        return;
      }
      setFallbackRoute(nextRoute);
      if (typeof window !== 'undefined') {
        const nextSearch = serializeRouteToSearch(nextRoute);
        const nextUrl = `${window.location.pathname}${nextSearch}`;
        try {
          window.history.pushState(nextRoute, '', nextUrl);
        } catch {
          // Ignore history restrictions in opaque origins
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [navigationAdapter]
  );

  const login = useCallback(
    async (email: string, password: string, method: AuditEvent['auth'] = 'password') => {
      const normalized = email.trim().toLowerCase();

      if (repositories.mode === 'api') {
        try {
          const authRes = await repositories.auth.login({
            email: normalized,
            password,
            method,
          });
          if (!authRes.ok || !authRes.user) {
            return {
              ok: false,
              error:
                authRes.error ||
                t(
                  lang,
                  'Incorrect email or password, or account access is revoked.',
                  'ایمیل یا رمز عبور اشتباه است یا دسترسی حساب غیرفعال شده است.'
                ),
            };
          }
          setCurrentUserId(authRes.user.id);
          await snapshotQuery.refetch();
          navigate('dashboard');
          navigationAdapter?.refresh?.();
          return { ok: true, user: authRes.user };
        } catch (error: unknown) {
          const err = normalizeUnknownError(error);
          logger.warn('auth.api_login_failed', { code: err.code, message: err.message });
          return {
            ok: false,
            error:
              err.message ||
              t(
                lang,
                'Unable to authenticate with the server right now.',
                'در حال حاضر امکان احراز هویت با سرور وجود ندارد.'
              ),
          };
        }
      }

      let authenticatedUser: User | undefined;

      if (syncServerSession) {
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: normalized, password, method }),
            cache: 'no-store',
          });
          const payload: unknown = await response.json();
          const hasValidServerUser =
            typeof payload === 'object' &&
            payload !== null &&
            'ok' in payload &&
            payload.ok === true &&
            'user' in payload &&
            typeof payload.user === 'object' &&
            payload.user !== null &&
            'id' in payload.user &&
            typeof payload.user.id === 'string';
          if (!response.ok || !hasValidServerUser) {
            addAudit('session.login', ['Sign-in rejected', 'ورود رد شد'], {
              method: 'POST',
              result: 'denied',
              auth: method,
              emailOverride: normalized,
            });
            return {
              ok: false,
              error: t(
                lang,
                'Incorrect email or password, or account access is revoked.',
                'ایمیل یا رمز عبور اشتباه است یا دسترسی حساب غیرفعال شده است.'
              ),
            };
          }
          const serverUserId = (payload as { user: { id: string } }).user.id;
          authenticatedUser = dbRef.current.users.find((u) => u.id === serverUserId && u.active);
        } catch (error: unknown) {
          const err = normalizeUnknownError(error);
          logger.warn('auth.session_route_failed', { code: err.code, message: err.message });
          return {
            ok: false,
            error: t(
              lang,
              'Unable to authenticate with the server right now.',
              'در حال حاضر امکان احراز هویت با سرور وجود ندارد.'
            ),
          };
        }
      } else {
        const account = dbRef.current.users.find((u) => u.email.toLowerCase() === normalized);
        if (!account || !account.active || (method === 'password' && account.password !== password)) {
          addAudit('session.login', ['Sign-in rejected', 'ورود رد شد'], {
            method: 'POST',
            result: 'denied',
            auth: method,
            emailOverride: normalized,
          });
          return {
            ok: false,
            error: t(
              lang,
              'Incorrect email or password, or account access is revoked.',
              'ایمیل یا رمز عبور اشتباه است یا دسترسی حساب غیرفعال شده است.'
            ),
          };
        }
        authenticatedUser = account;
      }

      if (!authenticatedUser) {
        return {
          ok: false,
          error: t(
            lang,
            'Incorrect email or password, or account access is revoked.',
            'ایمیل یا رمز عبور اشتباه است یا دسترسی حساب غیرفعال شده است.'
          ),
        };
      }

      const now = Date.now();
      const targetAccount = authenticatedUser;
      updateDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === targetAccount.id ? { ...u, online: true, lastLogin: now, lastActivity: now } : u
        ),
        audit: [
          {
            id: `evt-${now}`,
            time: now,
            actor: targetAccount.id,
            email: targetAccount.email,
            targetUserId: targetAccount.id,
            action: 'session.login',
            summary: [
              `Signed in via ${
                method === 'keycloak'
                  ? 'Keycloak SSO'
                  : method === 'saml'
                  ? 'SAML 2.0 SSO'
                  : method === 'oidc'
                  ? 'OpenID Connect SSO'
                  : method === 'emailOAuth'
                  ? 'Organization Email SSO'
                  : 'Password'
              }`,
              `ورود موفق با ${
                method === 'keycloak'
                  ? 'Keycloak SSO'
                  : method === 'saml'
                  ? 'SAML 2.0 SSO'
                  : method === 'oidc'
                  ? 'OpenID Connect SSO'
                  : method === 'emailOAuth'
                  ? 'ایمیل سازمانی SSO'
                  : 'رمز عبور'
              }`,
            ],
            method: 'POST',
            auth: method,
            result: 'success',
            duration: 14,
            ip: '192.0.2.12',
          },
          ...prev.audit,
        ],
      }));

      setCurrentUserId(targetAccount.id);
      mockStore?.setActiveUserId(targetAccount.id);
      void repositories.auth.login({ email: normalized, password, method }).catch((error: unknown) => {
        const err = normalizeUnknownError(error);
        logger.warn('auth.login_sync_warning', { code: err.code, message: err.message });
      });
      navigate('dashboard');
      navigationAdapter?.refresh?.();
      return { ok: true, user: targetAccount };
    },
    [
      lang,
      addAudit,
      updateDb,
      mockStore,
      repositories,
      snapshotQuery,
      navigate,
      navigationAdapter,
      syncServerSession,
    ]
  );

  const completePasswordChange = useCallback(
    (newPassword: string) => {
      if (!currentUserId) return;
      updateDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUserId
            ? { ...u, password: newPassword, mustChangePassword: false, lastActivity: Date.now() }
            : u
        ),
      }));
      void repositories.auth.changePassword(currentUserId, newPassword).catch((error: unknown) => {
        const err = normalizeUnknownError(error);
        logger.warn('auth.password_sync_warning', { code: err.code, message: err.message });
      });
      addAudit(
        'profile.password',
        ['Updated temporary password on first sign-in', 'تغییر رمز موقت در اولین ورود'],
        { targetUserId: currentUserId }
      );
      showToast(t(lang, 'Password updated successfully', 'رمز عبور با موفقیت تغییر یافت'));
    },
    [currentUserId, updateDb, repositories.auth, addAudit, showToast, lang]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    mockStore?.setActiveUserId(null);
    void repositories.auth.logout().catch((error: unknown) => {
      const err = normalizeUnknownError(error);
      logger.warn('auth.logout_warning', { code: err.code, message: err.message });
    });
    if (syncServerSession && navigationAdapter) {
      void fetch('/api/auth/logout', { method: 'POST', cache: 'no-store' })
        .catch(() => undefined)
        .finally(() => {
          navigationAdapter.push('/login');
          navigationAdapter.refresh?.();
        });
      return;
    }
    navigate('dashboard');
  }, [mockStore, repositories.auth, navigate, navigationAdapter, syncServerSession]);

  const resetDemo = useCallback(() => {
    resetMutation.mutate(undefined, {
      onSuccess: () => {
        setCurrentUserId('admin');
        navigate('dashboard');
        showToast(t(lang, 'Demo data reset to defaults', 'داده‌های دمو به حالت اولیه بازنشانی شد'));
      },
    });
  }, [resetMutation, navigate, lang, showToast]);

  const copyToClipboard = useCallback(
    (text: string, successMessage?: string) => {
      const onSuccess = () =>
        showToast(successMessage || t(lang, 'Copied to clipboard', 'در کلیپ‌بورد کپی شد'));
      const fallbackCopy = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          ta.style.pointerEvents = 'none';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          const ok = document.execCommand('copy');
          ta.remove();
          if (ok) {
            onSuccess();
          } else {
            showToast(t(lang, 'Copy failed — select manually', 'کپی خودکار ناموفق بود'), {
              problem: true,
            });
          }
        } catch {
          showToast(t(lang, 'Copy failed — select manually', 'کپی خودکار ناموفق بود'), {
            problem: true,
          });
        }
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(onSuccess, fallbackCopy);
      } else {
        fallbackCopy();
      }
    },
    [lang, showToast]
  );

  const downloadFile = useCallback((filename: string, content: string, mimeType: string) => {
    const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15_000);
  }, []);

  const downloadStandaloneHtml = useCallback(async () => {
    const filename = 'dide-negar-ai-v1.4.3.html';
    const syncHtmlAttrs = (rawHtml: string): string => {
      const dir = lang === 'fa' ? 'rtl' : 'ltr';
      const classAttr = theme === 'dark' ? ' class="dark"' : '';
      return rawHtml.replace(
        /<html[^>]*>/i,
        `<html data-standalone="1" lang="${lang}" dir="${dir}"${classAttr}>`
      );
    };
    if (typeof document !== 'undefined' && document.documentElement.dataset.standalone === '1') {
      try {
        const clone = document.documentElement.cloneNode(true) as HTMLElement;
        const root = clone.querySelector('#root');
        if (root) {
          root.innerHTML = '';
        }
        const serialized = `<!doctype html>\n${clone.outerHTML}`;
        downloadFile(filename, syncHtmlAttrs(serialized), 'text/html;charset=utf-8');
        showToast(t(lang, 'Standalone HTML downloaded', 'فایل HTML مستقل دانلود شد'));
        return;
      } catch {
        // Fall through to fetch
      }
    }
    try {
      const res = await fetch(`/${filename}?v=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const htmlContent = await res.text();
      downloadFile(filename, syncHtmlAttrs(htmlContent), 'text/html;charset=utf-8');
      showToast(t(lang, 'Standalone HTML downloaded', 'فایل HTML مستقل دانلود شد'));
    } catch {
      showToast(
        t(lang, 'Could not download standalone HTML', 'دانلود فایل HTML با خطا مواجه شد'),
        { problem: true }
      );
    }
  }, [downloadFile, lang, theme, showToast]);

  const tr = useCallback((en: string, fa: string) => t(lang, en, fa), [lang]);
  const loc = useCallback((val: LocalizedText | undefined | null) => pickText(val, lang), [lang]);

  const snapshotError = snapshotQuery.error ? normalizeUnknownError(snapshotQuery.error) : null;
  const refetchSnapshot = useCallback(() => {
    void snapshotQuery.refetch();
  }, [snapshotQuery]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      db,
      serverNow,
      isLoadingSnapshot: snapshotQuery.isLoading && !snapshotQuery.data,
      snapshotError,
      refetchSnapshot,
      dataSourceMode: repositories.mode,
      updateDb,
      resetDemo,
      lang,
      setLang,
      toggleLang,
      theme,
      setTheme,
      toggleTheme,
      latinDigits,
      setLatinDigits,
      currentUser,
      isAdmin,
      isManagerOrAdmin,
      route,
      navigate,
      login,
      completePasswordChange,
      logout,
      toasts,
      showToast,
      dismissToast,
      addAudit,
      copyToClipboard,
      downloadFile,
      downloadStandaloneHtml,
      isAppRouterManaged: Boolean(navigationAdapter),
      tr,
      loc,
    }),
    [
      db,
      serverNow,
      snapshotQuery.isLoading,
      snapshotQuery.data,
      snapshotError,
      refetchSnapshot,
      repositories.mode,
      updateDb,
      resetDemo,
      lang,
      setLang,
      toggleLang,
      theme,
      setTheme,
      toggleTheme,
      latinDigits,
      setLatinDigits,
      currentUser,
      isAdmin,
      isManagerOrAdmin,
      route,
      navigate,
      login,
      completePasswordChange,
      logout,
      toasts,
      showToast,
      dismissToast,
      addAudit,
      copyToClipboard,
      downloadFile,
      downloadStandaloneHtml,
      navigationAdapter,
      tr,
      loc,
    ]
  );

  return (
    <ServerTimeProvider initialNow={serverNow}>
      <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
    </ServerTimeProvider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
