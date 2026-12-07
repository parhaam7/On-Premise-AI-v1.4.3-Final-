'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Bot,
  Box,
  Cpu,
  Download,
  FileSearch,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Shield,
  Sun,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { AppShellLayout, BrandMark, ToastStack } from '@ds/index.ts';
import { ACCOUNT_ROLE_LABELS, formatNum } from '../domain/i18n.ts';
import { getActiveRolesForUser } from '../domain/logic.ts';
import type { RouteName } from '../domain/types.ts';
import { useWorkspace } from '../hooks/WorkspaceContext.tsx';
import { buildRouteHref } from '../router/routeSchema.ts';

interface NavItem {
  page: RouteName;
  label: string;
  icon: React.ReactNode;
  badge?: string;
}

export const WorkspaceShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    db,
    currentUser,
    isAdmin,
    isManagerOrAdmin,
    route,
    navigate,
    logout,
    lang,
    toggleLang,
    theme,
    toggleTheme,
    latinDigits,
    toasts,
    dismissToast,
    downloadStandaloneHtml,
    isAppRouterManaged,
    tr,
    loc,
  } = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const onlineUsersCount = db.users.filter((u) => u.active && u.online).length;
  const userActiveRulesCount = currentUser
    ? getActiveRolesForUser(db, currentUser.id).length
    : 0;

  const primaryNav: NavItem[] = isManagerOrAdmin
    ? [
        {
          page: 'dashboard',
          label: tr('Dashboard', 'داشبورد'),
          icon: <LayoutDashboard className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
        {
          page: 'roles',
          label: tr('Rules', 'قوانین'),
          icon: <Shield className="h-[17px] w-[17px]" strokeWidth={1.9} />,
          badge: formatNum(db.roles.length, lang, latinDigits),
        },
        {
          page: 'models',
          label: tr('Models', 'مدل‌ها'),
          icon: <Cpu className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
        {
          page: 'users',
          label: tr('Users', 'کاربران'),
          icon: <Users className="h-[17px] w-[17px]" strokeWidth={1.9} />,
          badge: formatNum(onlineUsersCount, lang, latinDigits),
        },
        {
          page: 'usage',
          label: tr('Current Usage', 'مصرف جاری'),
          icon: <Activity className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
      ]
    : [
        {
          page: 'dashboard',
          label: tr('My Home', 'خانه من'),
          icon: <LayoutDashboard className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
        {
          page: 'my-rules',
          label: tr('My Rules', 'قوانین من'),
          icon: <Shield className="h-[17px] w-[17px]" strokeWidth={1.9} />,
          badge: formatNum(userActiveRulesCount, lang, latinDigits),
        },
        {
          page: 'my-models',
          label: tr('My Models', 'مدل‌های من'),
          icon: <Cpu className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
        {
          page: 'keys',
          label: tr('My Keys', 'کلیدهای من'),
          icon: <KeyRound className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
        {
          page: 'usage',
          label: tr('My Usage', 'مصرف من'),
          icon: <Activity className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
        {
          page: 'profile',
          label: tr('My Account', 'حساب من'),
          icon: <UserCircle2 className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
      ];

  const secondaryNav: NavItem[] = [];
  if (isManagerOrAdmin) {
    if (currentUser?.role === 'manager') {
      secondaryNav.push(
        {
          page: 'my-rules',
          label: tr('My Rules', 'قوانین من'),
          icon: <Shield className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
        {
          page: 'my-models',
          label: tr('My Models', 'مدل‌های من'),
          icon: <Cpu className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        },
        {
          page: 'keys',
          label: tr('My Keys', 'کلیدهای من'),
          icon: <KeyRound className="h-[17px] w-[17px]" strokeWidth={1.9} />,
        }
      );
    }
    secondaryNav.push({
      page: 'audit',
      label: tr('Activity Log', 'گزارش فعالیت‌ها'),
      icon: <FileSearch className="h-[17px] w-[17px]" strokeWidth={1.9} />,
    });
    if (isAdmin) {
      secondaryNav.push({
        page: 'settings',
        label: tr('Settings', 'تنظیمات'),
        icon: <Settings className="h-[17px] w-[17px]" strokeWidth={1.9} />,
      });
    }
    secondaryNav.push({
      page: 'profile',
      label: tr('Account', 'حساب کاربری'),
      icon: <UserCircle2 className="h-[17px] w-[17px]" strokeWidth={1.9} />,
    });
  }

  const isActive = (page: RouteName) => {
    if (route.page === page) return true;
    if (page === 'roles' && (route.page === 'role-detail' || route.page === 'role-wizard')) return true;
    if (page === 'users' && route.page === 'user-detail') return true;
    if (page === 'models' && route.page === 'model-detail') return true;
    return false;
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, page: RouteName) => {
    setMobileMenuOpen(false);
    if (!isAppRouterManaged) {
      e.preventDefault();
      navigate(page);
    }
  };

  const renderNavLink = (item: NavItem) => {
    const active = isActive(item.page);
    const href = buildRouteHref(item.page);
    return (
      <Link
        key={item.page}
        href={href}
        onClick={(e) => handleLinkClick(e, item.page)}
        aria-current={active ? 'page' : undefined}
        className={`apple-nav-item group flex w-full items-center gap-2.5 rounded-full px-3.5 py-2 text-[13.5px] ${
          active
            ? 'apple-nav-item-active font-semibold text-[var(--apple-blue-text-on-tint)] dark:text-[#66B2FF]'
            : 'font-medium text-[var(--apple-text-secondary)] hover:text-[var(--apple-text)]'
        }`}
      >
        <span
          className={`relative z-10 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
            active
              ? 'text-[var(--apple-blue)] dark:text-[#5EA8FF]'
              : 'text-[var(--apple-text-muted)] group-hover:text-[var(--apple-text)]'
          }`}
        >
          {item.icon}
        </span>
        <span className="relative z-10 flex-1 truncate text-start">{item.label}</span>
        {item.badge && (
          <span
            className={`relative z-10 font-mono text-[11px] tabular-nums ${
              active
                ? 'font-semibold text-[var(--apple-blue-text-on-tint)] dark:text-[#66B2FF]'
                : 'text-[var(--apple-text-muted)]'
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pt-5 pb-4">
        <Link
          href="/"
          onClick={(e) => handleLinkClick(e, 'dashboard')}
          className="group flex min-w-0 items-center gap-3 text-start transition-transform duration-200 hover:scale-[1.015] active:scale-[0.985]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-[var(--apple-separator-strong)] bg-gradient-to-b from-[#3A3D45] to-[#17181C] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition-transform duration-200 group-hover:scale-105">
            <BrandMark size="md" />
          </div>
          <div className="min-w-0">
            <div className="font-display truncate text-[14.5px] font-semibold tracking-tight text-[var(--apple-text)]">
              {db.settings.siteName}
            </div>
            <div className="truncate text-[11.5px] text-[var(--apple-text-muted)]">
              {tr('Release v1.3 · Control Plane', 'نسخه ۱.۳ · سامانه کنترل')}
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="apple-toolbar-btn h-8 w-8 lg:hidden"
          aria-label={tr('Close menu', 'بستن منو')}
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      <nav
        className="flex-1 space-y-5 overflow-y-auto px-3 py-1"
        aria-label={tr('Main navigation', 'ناوبری اصلی')}
      >
        <div className="space-y-0.5">
          <div className="px-3.5 pb-1.5 text-[11.5px] font-medium text-[var(--apple-text-muted)]">
            {isManagerOrAdmin ? tr('Workspace', 'مدیریت سامانه') : tr('My Workspace', 'فضای شخصی')}
          </div>
          {primaryNav.map(renderNavLink)}
        </div>

        {(db.settings.enableLocalModelsSlot || db.settings.enableIsolatedAgentsSlot) && (
          <div className="space-y-0.5 border-t border-[var(--apple-separator)] pt-4">
            <div className="px-3.5 pb-1.5 text-[11.5px] font-medium text-[var(--apple-text-muted)]">
              {tr('Modules', 'ماژول‌ها')}
            </div>
            {db.settings.enableLocalModelsSlot && (
              <div className="flex items-center gap-2.5 rounded-full px-3.5 py-2 text-xs text-[var(--apple-text-muted)]">
                <Box className="h-4 w-4 shrink-0" />
                <span className="truncate">{tr('Local Models (Preview)', 'مدل‌های محلی')}</span>
              </div>
            )}
            {db.settings.enableIsolatedAgentsSlot && (
              <div className="flex items-center gap-2.5 rounded-full px-3.5 py-2 text-xs text-[var(--apple-text-muted)]">
                <Bot className="h-4 w-4 shrink-0" />
                <span className="truncate">{tr('Isolated Agents (Preview)', 'عامل‌های ایزوله')}</span>
              </div>
            )}
          </div>
        )}

        {secondaryNav.length > 0 && (
          <div className="space-y-0.5 border-t border-[var(--apple-separator)] pt-4">
            <div className="px-3.5 pb-1.5 text-[11.5px] font-medium text-[var(--apple-text-muted)]">
              {tr('Governance', 'حاکمیت و تنظیمات')}
            </div>
            {secondaryNav.map(renderNavLink)}
          </div>
        )}
      </nav>

      {currentUser && (
        <div className="p-2.5">
          <div className="flex items-center gap-2.5 rounded-[14px] border border-[var(--apple-separator)] bg-[var(--apple-fill-quaternary)] p-2.5">
            <div className="relative flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-[var(--apple-blue-tint)] text-xs font-semibold text-[var(--apple-blue-text-on-tint)] dark:text-[#66B2FF]">
              {loc(currentUser.name).slice(0, 2).toUpperCase()}
              <span className="absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--apple-sidebar-bg)] bg-[var(--apple-green-solid)]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-[var(--apple-text)]">
                {loc(currentUser.name)}
              </div>
              <div className="truncate text-[11px] text-[var(--apple-text-muted)]">
                {loc(ACCOUNT_ROLE_LABELS[currentUser.role])}
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title={tr('Sign out', 'خروج')}
              aria-label={tr('Sign out', 'خروج')}
              className="m3-icon-btn h-8 w-8 shrink-0 hover:!bg-[var(--apple-red-tint)] hover:!text-[var(--apple-red)]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const headerStart = (
    <>
      <button
        type="button"
        onClick={() => setMobileMenuOpen(true)}
        className="apple-glass-pill apple-toolbar-btn h-10 w-10 lg:hidden"
        aria-label={tr('Open menu', 'باز کردن منو')}
      >
        <Menu className="h-4.5 w-4.5" />
      </button>
      <div className="apple-glass-pill hidden h-10 min-w-0 items-center gap-2 rounded-full px-3.5 text-xs text-[var(--apple-text-muted)] sm:inline-flex">
        <span
          className="h-2 w-2 shrink-0 rounded-full bg-[var(--apple-green-solid)]"
          aria-hidden="true"
        />
        <span className="truncate font-mono text-[11.5px] font-medium text-[var(--apple-text-secondary)] ltr-isolate">
          {db.settings.gateway}
        </span>
      </div>
    </>
  );

  const headerEnd = (
    <>
      <button
        type="button"
        data-testid="download-html-btn"
        onClick={downloadStandaloneHtml}
        className="apple-glass-pill apple-toolbar-btn h-10 whitespace-nowrap px-3.5 text-xs font-medium text-[var(--apple-text)]"
        title={tr('Download self-contained standalone HTML file', 'دانلود فایل HTML مستقل و آفلاین')}
      >
        <Download className="h-3.5 w-3.5 shrink-0 text-[var(--apple-blue)]" />
        <span className="hidden sm:inline">{tr('Download HTML', 'دانلود HTML')}</span>
      </button>

      <div className="apple-glass-pill inline-flex h-10 items-center gap-0.5 rounded-full p-1">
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
          aria-label={tr('Toggle color theme', 'تغییر تم رنگی')}
          title={theme === 'dark' ? tr('Light theme', 'تم روشن') : tr('Dark theme', 'تم تیره')}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 shrink-0" />
          ) : (
            <Moon className="h-4 w-4 shrink-0" />
          )}
        </button>
      </div>
    </>
  );

  return (
    <AppShellLayout
      sidebar={sidebarContent}
      headerStart={headerStart}
      headerEnd={headerEnd}
      mobileMenuOpen={mobileMenuOpen}
      onCloseMobileMenu={() => setMobileMenuOpen(false)}
      toastStack={
        <ToastStack
          items={toasts}
          onDismiss={dismissToast}
          undoLabel={tr('Undo', 'بازگردانی')}
          dismissLabel={tr('Dismiss', 'بستن')}
        />
      }
    >
      {children}
    </AppShellLayout>
  );
};
