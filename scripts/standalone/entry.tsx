import React from 'react';
import { createRoot } from 'react-dom/client';
import '@app/globals.css';
import { AppProviders } from '@app/providers/AppProviders.tsx';
import { WorkspaceAuthOverlay } from '@app/providers/WorkspaceAuthOverlay.tsx';
import { ErrorState, PageSkeleton } from '@ds/index.ts';
import { useWorkspace, WorkspaceShell } from '@features/workspace';
import { AuditPage } from '@pages/AuditPage.tsx';
import { AuthPage } from '@pages/AuthPage.tsx';
import { DashboardPage } from '@pages/DashboardPage.tsx';
import { KeysPage } from '@pages/KeysPage.tsx';
import { ModelDetailPage } from '@pages/ModelDetailPage.tsx';
import { ModelsPage } from '@pages/ModelsPage.tsx';
import { MyModelsPage } from '@pages/MyModelsPage.tsx';
import { MyRulesPage } from '@pages/MyRulesPage.tsx';
import { ProfilePage } from '@pages/ProfilePage.tsx';
import { RoleDetailPage } from '@pages/RoleDetailPage.tsx';
import { RolesPage } from '@pages/RolesPage.tsx';
import { RoleWizardPage } from '@pages/RoleWizardPage.tsx';
import { SettingsPage } from '@pages/SettingsPage.tsx';
import { UsagePage } from '@pages/UsagePage.tsx';
import { UserDetailPage } from '@pages/UserDetailPage.tsx';
import { UsersPage } from '@pages/UsersPage.tsx';

const StandaloneWorkspaceApp: React.FC = () => {
  const {
    currentUser,
    isAdmin,
    isManagerOrAdmin,
    route,
    isLoadingSnapshot,
    snapshotError,
    refetchSnapshot,
    tr,
  } = useWorkspace();

  if (snapshotError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--apple-canvas)] p-6">
        <ErrorState
          title={tr('Unable to load workspace', 'بارگذاری فضای کاری ناموفق بود')}
          message={snapshotError.message}
          retryLabel={tr('Retry', 'تلاش مجدد')}
          onRetry={refetchSnapshot}
        />
      </div>
    );
  }

  if (isLoadingSnapshot) {
    return <PageSkeleton label={tr('Loading workspace...', 'در حال بارگذاری فضای کاری...')} />;
  }

  if (!currentUser) {
    return (
      <div className="apple-page-enter">
        <AuthPage />
      </div>
    );
  }

  const renderPage = () => {
    switch (route.page) {
      case 'dashboard':
        return <DashboardPage />;
      case 'roles':
        return isManagerOrAdmin ? <RolesPage /> : <MyRulesPage />;
      case 'role-wizard':
        return isManagerOrAdmin ? <RoleWizardPage editRoleId={route.id} /> : <MyRulesPage />;
      case 'role-detail':
        return isManagerOrAdmin && route.id ? <RoleDetailPage roleId={route.id} /> : <MyRulesPage />;
      case 'models':
        return isManagerOrAdmin ? <ModelsPage /> : <MyModelsPage />;
      case 'model-detail':
        return isManagerOrAdmin && route.id ? (
          <ModelDetailPage sourceId={route.id} />
        ) : (
          <MyModelsPage />
        );
      case 'users':
        return isManagerOrAdmin ? <UsersPage /> : <DashboardPage />;
      case 'user-detail':
        return isManagerOrAdmin && route.id ? (
          <UserDetailPage userId={route.id} />
        ) : (
          <DashboardPage />
        );
      case 'my-rules':
        return <MyRulesPage />;
      case 'my-models':
        return <MyModelsPage />;
      case 'usage':
        return <UsagePage initialKeyId={route.id} />;
      case 'keys':
        return <KeysPage initialTab={route.tab} />;
      case 'audit':
        return isManagerOrAdmin ? <AuditPage /> : <DashboardPage />;
      case 'settings':
        return isAdmin ? <SettingsPage /> : <DashboardPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <WorkspaceShell>
      <WorkspaceAuthOverlay>{renderPage()}</WorkspaceAuthOverlay>
    </WorkspaceShell>
  );
};

const initialLang = document.documentElement.lang === 'fa' ? 'fa' : 'en';
const initialTheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <AppProviders
        useNextRouter={false}
        syncServerSession={false}
        initialLang={initialLang}
        initialTheme={initialTheme}
      >
        <StandaloneWorkspaceApp />
      </AppProviders>
    </React.StrictMode>
  );
}
