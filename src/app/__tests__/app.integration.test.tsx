import React, { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from '@core/index.ts';
import { ConfirmModal, Drawer, ErrorState, PageSkeleton, SegmentedControl } from '@ds/index.ts';
import {
  createSeedDatabase,
  DEMO_PASSWORD,
  useWorkspace,
  WorkspaceShell,
  type AppDatabase,
} from '@features/workspace';
import { AuditPage } from '@pages/AuditPage.tsx';
import { AuthPage, ForcePasswordChangeModal } from '@pages/AuthPage.tsx';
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
import { createAppContainer, type AppContainer } from '../di/container.ts';
import { AppProviders } from '../providers/AppProviders.tsx';

function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

const TestWorkspaceViewSwitch: React.FC = () => {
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
      <div className="flex min-h-screen items-center justify-center p-6">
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
    return <AuthPage />;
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
      {renderPage()}
      {currentUser.mustChangePassword && <ForcePasswordChangeModal />}
    </WorkspaceShell>
  );
};

const TestAppHarness: React.FC<{
  container?: AppContainer;
  queryClient?: QueryClient;
  initialUserId?: string | null;
}> = ({ container, queryClient, initialUserId }) => (
  <AppProviders container={container} queryClient={queryClient} initialUserId={initialUserId}>
    <TestWorkspaceViewSwitch />
  </AppProviders>
);

describe('Enterprise AI Control Plane — User-Centric Integration Flows', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
  });

  it('renders Admin Dashboard, switches interactive KPI metric tabs, and navigates across routes with URL sync', async () => {
    const user = userEvent.setup();
    const container = createAppContainer({
      mockOptions: { persistDemoState: false, latencyMs: 0 },
    });

    render(
      <TestAppHarness
        container={container}
        queryClient={createTestQueryClient()}
        initialUserId="admin"
      />
    );

    // Dashboard heading & live insights render
    expect(await screen.findByRole('heading', { name: /Workspace Overview/i })).toBeInTheDocument();
    expect(screen.getByText(/Past-Hour Top Token Consumers/i)).toBeInTheDocument();
    expect(screen.getByText(/Online Now/i)).toBeInTheDocument();

    // Switch chart style to Bar chart
    const barChartBtn = screen.getByRole('button', { name: /Bar chart/i });
    await user.click(barChartBtn);
    expect(barChartBtn).toHaveAttribute('aria-pressed', 'true');

    // Navigate to Rules page via sidebar navigation (Next.js Link)
    const mainNav = screen.getByRole('navigation', { name: /Main navigation/i });
    const rulesNav = within(mainNav).getByRole('link', { name: /^Rules/i });
    expect(rulesNav).toHaveAttribute('href', '/roles');
    await user.click(rulesNav);
    expect(await screen.findByRole('heading', { name: /^Rules$/i })).toBeInTheDocument();
    expect(window.location.search).toContain('page=roles');

    // Navigate to Users page
    const usersNav = within(mainNav).getByRole('link', { name: /^Users/i });
    expect(usersNav).toHaveAttribute('href', '/users');
    await user.click(usersNav);
    expect(await screen.findByRole('heading', { name: /^Users$/i })).toBeInTheDocument();
    expect(window.location.search).toContain('page=users');
  });

  it('handles Sign-Out and Sign-In flow including invalid password rejection and valid login', async () => {
    const user = userEvent.setup();
    const container = createAppContainer({
      mockOptions: { persistDemoState: false, latencyMs: 0 },
    });

    render(
      <TestAppHarness
        container={container}
        queryClient={createTestQueryClient()}
        initialUserId={null}
      />
    );

    // Auth page renders email & password form
    const emailInput = await screen.findByLabelText(/Work email/i);
    const passwordInput = screen.getByLabelText(/Password/i);
    const signInBtn = screen.getByRole('button', { name: /Sign in with Password/i });

    // Schema-driven field-level validation (aria-invalid & aria-describedby)
    await user.clear(emailInput);
    await user.type(emailInput, 'not-an-email');
    await user.clear(passwordInput);
    await user.click(signInBtn);

    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    expect(emailInput).toHaveAttribute('aria-describedby', 'auth-email-error');
    expect(passwordInput).toHaveAttribute('aria-invalid', 'true');
    expect(passwordInput).toHaveAttribute('aria-describedby', 'auth-password-error');
    expect(screen.getByText(/Enter a valid organization email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();

    // Rejected invalid password
    await user.clear(emailInput);
    await user.type(emailInput, 'sara@onprem.example');
    await user.clear(passwordInput);
    await user.type(passwordInput, 'wrongpass');
    await user.click(signInBtn);

    expect(
      await screen.findByText(/Incorrect email or password, or account access is revoked/i)
    ).toBeInTheDocument();

    // Valid demo password signs in as Sara and lands on member Dashboard
    await user.clear(passwordInput);
    await user.type(passwordInput, DEMO_PASSWORD);
    await user.click(signInBtn);

    expect(await screen.findByRole('heading', { name: /Welcome back, Sara/i })).toBeInTheDocument();
  });

  it('displays layout-preserving loading skeleton while snapshot is pending and resolves cleanly', async () => {
    const container = createAppContainer({
      mockOptions: { persistDemoState: false, latencyMs: 0 },
    });
    const realSnapshot = await container.repositories.workspace.getSnapshot();

    let resolveSnapshot!: (db: AppDatabase) => void;
    const pendingPromise = new Promise<AppDatabase>((resolve) => {
      resolveSnapshot = resolve;
    });

    const deferredContainer = {
      ...container,
      mockStore: null,
      repositories: {
        ...container.repositories,
        workspace: {
          ...container.repositories.workspace,
          getSnapshot: () => pendingPromise,
        },
      },
    };

    render(
      <TestAppHarness
        container={deferredContainer}
        queryClient={createTestQueryClient()}
        initialUserId="admin"
      />
    );

    expect(await screen.findByLabelText(/Loading workspace/i)).toBeInTheDocument();

    resolveSnapshot(realSnapshot);
    expect(await screen.findByRole('heading', { name: /Workspace Overview/i })).toBeInTheDocument();
  });

  it('renders recoverable ErrorState when snapshot fails and recovers upon clicking Retry', async () => {
    const user = userEvent.setup();
    const container = createAppContainer({
      mockOptions: { persistDemoState: false, latencyMs: 0 },
    });
    container.mockStore?.setSimulationMode('error');

    render(
      <TestAppHarness
        container={container}
        queryClient={createTestQueryClient()}
        initialUserId="admin"
      />
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Unable to load workspace/i)).toBeInTheDocument();

    // Recover backend and click Retry
    container.mockStore?.setSimulationMode('normal');
    await user.click(screen.getByRole('button', { name: /Retry/i }));

    expect(await screen.findByRole('heading', { name: /Workspace Overview/i })).toBeInTheDocument();
  });

  it('renders empty state gracefully without crashes when workspace has zero usage/rules', async () => {
    const container = createAppContainer({
      mockOptions: { persistDemoState: false, latencyMs: 0 },
    });
    container.mockStore?.setSimulationMode('empty');
    window.history.replaceState({}, '', '/?page=roles');

    render(
      <TestAppHarness
        container={container}
        queryClient={createTestQueryClient()}
        initialUserId="admin"
      />
    );

    expect(await screen.findByText(/No rules match your filters/i)).toBeInTheDocument();
  });

  it('dismisses accessible Drawer and ConfirmModal via Escape key and restores focus', async () => {
    const user = userEvent.setup();

    const OverlayHarness: React.FC = () => {
      const [drawerOpen, setDrawerOpen] = useState(false);
      const [modalOpen, setModalOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setDrawerOpen(true)}>
            Open Drawer
          </button>
          <button type="button" onClick={() => setModalOpen(true)}>
            Open Confirm
          </button>
          <Drawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            title="Test Drawer"
            closeLabel="Close Drawer"
          >
            <p>Drawer body</p>
          </Drawer>
          <ConfirmModal
            open={modalOpen}
            onCancel={() => setModalOpen(false)}
            onConfirm={() => setModalOpen(false)}
            title="Confirm Deletion"
            description="Are you sure?"
            confirmLabel="Delete"
            cancelLabel="Cancel"
            danger
          />
        </div>
      );
    };

    render(<OverlayHarness />);

    const openDrawerBtn = screen.getByRole('button', { name: 'Open Drawer' });
    await user.click(openDrawerBtn);
    const drawerDialog = screen.getByRole('dialog', { name: 'Test Drawer' });
    expect(drawerDialog).toBeInTheDocument();
    expect(drawerDialog.contains(document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Test Drawer' })).not.toBeInTheDocument();
    });
    expect(openDrawerBtn).toHaveFocus();

    const openConfirmBtn = screen.getByRole('button', { name: 'Open Confirm' });
    await user.click(openConfirmBtn);
    const confirmDialog = screen.getByRole('dialog', { name: 'Confirm Deletion' });
    expect(confirmDialog).toBeInTheDocument();

    const cancelBtn = within(confirmDialog).getByRole('button', { name: 'Cancel' });
    const deleteBtn = within(confirmDialog).getByRole('button', { name: 'Delete' });
    expect(cancelBtn).toHaveFocus();
    await user.keyboard('{Tab}');
    expect(deleteBtn).toHaveFocus();
    await user.keyboard('{Tab}');
    expect(cancelBtn).toHaveFocus();
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(deleteBtn).toHaveFocus();

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Confirm Deletion' })).not.toBeInTheDocument();
    });
    expect(openConfirmBtn).toHaveFocus();
  });

  it('supports arrow/Home/End keyboard navigation on SegmentedControl', async () => {
    const user = userEvent.setup();
    const SegmentedHarness: React.FC = () => {
      const [windowVal, setWindowVal] = useState<'1h' | '24h' | '7d'>('1h');
      return (
        <SegmentedControl
          ariaLabel="Time range"
          value={windowVal}
          onChange={setWindowVal}
          options={[
            { id: '1h', label: '1h' },
            { id: '24h', label: '24h' },
            { id: '7d', label: '7d' },
          ]}
        />
      );
    };

    render(<SegmentedHarness />);
    const btn1h = screen.getByRole('button', { name: '1h' });
    const btn24h = screen.getByRole('button', { name: '24h' });
    const btn7d = screen.getByRole('button', { name: '7d' });

    btn1h.focus();
    await user.keyboard('{ArrowRight}');
    expect(btn24h).toHaveAttribute('aria-pressed', 'true');
    expect(btn24h).toHaveFocus();

    await user.keyboard('{End}');
    expect(btn7d).toHaveAttribute('aria-pressed', 'true');
    expect(btn7d).toHaveFocus();

    await user.keyboard('{Home}');
    expect(btn1h).toHaveAttribute('aria-pressed', 'true');
    expect(btn1h).toHaveFocus();
  });

  it('isolates subtree render errors inside ErrorBoundary and recovers when reset', async () => {
    const user = userEvent.setup();
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const Bomb: React.FC<{ shouldThrow: boolean }> = ({ shouldThrow }) => {
        if (shouldThrow) {
          throw new Error('Simulated widget crash');
        }
        return <p>Healthy Widget</p>;
      };

      const BoundaryHarness: React.FC = () => {
        const [broken, setBroken] = useState(true);
        return (
          <ErrorBoundary
            scope="test-widget"
            resetKeys={[broken]}
            fallback={({ error, reset }) => (
              <div role="alert">
                <span>{error.message}</span>
                <button
                  type="button"
                  onClick={() => {
                    setBroken(false);
                    reset();
                  }}
                >
                  Recover Widget
                </button>
              </div>
            )}
          >
            <Bomb shouldThrow={broken} />
          </ErrorBoundary>
        );
      };

      render(<BoundaryHarness />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(/Simulated widget crash/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Recover Widget/i }));
      expect(screen.getByText('Healthy Widget')).toBeInTheDocument();
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('authenticates against AuthRepository in live API mode with zero UI edits', async () => {
    const user = userEvent.setup();
    const seed = createSeedDatabase();
    const apiAdmin = seed.users.find((u) => u.id === 'admin');
    if (!apiAdmin) throw new Error('Expected seed admin');

    const sanitizedSnapshot: AppDatabase = {
      ...seed,
      users: seed.users.map((u) => ({ ...u, password: '' })),
    };

    const baseContainer = createAppContainer({
      mockOptions: { persistDemoState: false, latencyMs: 0 },
    });

    const loginSpy = vi.fn(async (payload: { email: string; password: string }) => {
      if (payload.email === 'admin@onprem.example' && payload.password === 'LiveApiSecret!99') {
        return { ok: true, user: { ...apiAdmin, password: '' } };
      }
      return { ok: false, error: 'Backend rejected credentials' };
    });

    const apiContainer = {
      ...baseContainer,
      mockStore: null,
      repositories: {
        mode: 'api' as const,
        workspace: {
          ...baseContainer.repositories.workspace,
          getSnapshot: vi.fn(async () => sanitizedSnapshot),
        },
        auth: {
          ...baseContainer.repositories.auth,
          getCurrentUser: vi.fn(async () => null),
          login: loginSpy,
        },
      },
    };

    render(
      <TestAppHarness
        container={apiContainer}
        queryClient={createTestQueryClient()}
        initialUserId={null}
      />
    );

    const emailInput = await screen.findByLabelText(/Work email/i);
    const passwordInput = screen.getByLabelText(/Password/i);
    const signInBtn = screen.getByRole('button', { name: /Sign in with Password/i });

    await user.clear(emailInput);
    await user.type(emailInput, 'admin@onprem.example');
    await user.clear(passwordInput);
    await user.type(passwordInput, 'bad-secret');
    await user.click(signInBtn);

    expect(await screen.findByText(/Backend rejected credentials/i)).toBeInTheDocument();

    await user.clear(passwordInput);
    await user.type(passwordInput, 'LiveApiSecret!99');
    await user.click(signInBtn);

    expect(loginSpy).toHaveBeenCalledWith({
      email: 'admin@onprem.example',
      password: 'LiveApiSecret!99',
      method: 'password',
    });
    expect(await screen.findByRole('heading', { name: /Workspace Overview/i })).toBeInTheDocument();
  });

  it('validates ProfilePage display name and password forms with accessible error bindings', async () => {
    const user = userEvent.setup();
    const container = createAppContainer({
      mockOptions: { persistDemoState: false, latencyMs: 0 },
    });
    window.history.replaceState({}, '', '/?page=profile');

    render(
      <TestAppHarness
        container={container}
        queryClient={createTestQueryClient()}
        initialUserId="admin"
      />
    );

    const nameInput = await screen.findByLabelText(/Display Name/i);
    await user.clear(nameInput);
    await user.click(screen.getByRole('button', { name: /Save Profile/i }));
    expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput).toHaveAttribute('aria-describedby', 'profile-display-name-error');

    const curPwInput = screen.getByLabelText(/Current Password/i);
    const newPwInput = screen.getByLabelText(/New Password/i);
    await user.type(curPwInput, DEMO_PASSWORD);
    await user.type(newPwInput, 'short');
    await user.click(screen.getByRole('button', { name: /Update Password/i }));
    expect(newPwInput).toHaveAttribute('aria-invalid', 'true');
    expect(newPwInput).toHaveAttribute('aria-describedby', 'profile-new-password-error');
  });
});
