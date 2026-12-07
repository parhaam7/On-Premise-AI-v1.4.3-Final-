'use client';

import React, { useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  HydrationBoundary,
  QueryClient,
  QueryClientProvider,
  type DehydratedState,
} from '@tanstack/react-query';
import { ErrorBoundary, isAppError } from '@core/index.ts';
import { ErrorState } from '@ds/index.ts';
import {
  RepositoryProvider,
  WorkspaceProvider,
  parseRouteFromPathname,
  type AppDatabase,
  type Lang,
  type Theme,
  type WorkspaceNavigationAdapter,
} from '@features/workspace';
import { useSpecularPointerGlow } from '@shared/index.ts';
import { createAppContainer, type AppContainer } from '../di/container.ts';

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (isAppError(error) && !error.retryable) {
            return false;
          }
          return failureCount < 1;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

const SpecularGlowEffect: React.FC = () => {
  useSpecularPointerGlow();
  return null;
};

interface NextWorkspaceBridgeProps {
  children: React.ReactNode;
  initialUserId?: string | null;
  initialSnapshot?: AppDatabase;
  initialServerNow?: number;
  initialLang?: Lang;
  initialTheme?: Theme;
  initialLatinDigits?: boolean;
  syncServerSession?: boolean;
}

const NextWorkspaceBridge: React.FC<NextWorkspaceBridgeProps> = ({
  children,
  initialUserId,
  initialSnapshot,
  initialServerNow,
  initialLang,
  initialTheme,
  initialLatinDigits,
  syncServerSession,
}) => {
  const pathname = usePathname() ?? '/';
  const router = useRouter();

  const currentRoute = useMemo(() => parseRouteFromPathname(pathname), [pathname]);

  const navigationAdapter = useMemo<WorkspaceNavigationAdapter>(
    () => ({
      pathname,
      currentRoute,
      push: (href: string) => router.push(href),
      replace: (href: string) => router.replace(href),
      refresh: () => router.refresh(),
    }),
    [pathname, currentRoute, router]
  );

  return (
    <WorkspaceProvider
      initialUserId={initialUserId}
      initialSnapshot={initialSnapshot}
      initialServerNow={initialServerNow}
      initialLang={initialLang}
      initialTheme={initialTheme}
      initialLatinDigits={initialLatinDigits}
      navigationAdapter={navigationAdapter}
      syncServerSession={syncServerSession}
    >
      {children}
    </WorkspaceProvider>
  );
};

export interface AppProvidersProps {
  children: React.ReactNode;
  container?: AppContainer;
  queryClient?: QueryClient;
  dehydratedState?: DehydratedState;
  initialUserId?: string | null;
  initialSnapshot?: AppDatabase;
  initialServerNow?: number;
  initialLang?: Lang;
  initialTheme?: Theme;
  initialLatinDigits?: boolean;
  useNextRouter?: boolean;
  syncServerSession?: boolean;
}

export const AppProviders: React.FC<AppProvidersProps> = ({
  children,
  container: providedContainer,
  queryClient: providedQueryClient,
  dehydratedState,
  initialUserId,
  initialSnapshot,
  initialServerNow,
  initialLang,
  initialTheme,
  initialLatinDigits,
  useNextRouter = false,
  syncServerSession = false,
}) => {
  const [defaultContainer] = useState<AppContainer>(() =>
    createAppContainer({
      mockOptions: {
        deferStorageHydration: useNextRouter,
        now: initialServerNow,
      },
    })
  );
  const [defaultQueryClient] = useState<QueryClient>(() => createAppQueryClient());

  const container = providedContainer ?? defaultContainer;
  const queryClient = providedQueryClient ?? defaultQueryClient;

  const repoContextValue = useMemo(
    () => ({
      repositories: container.repositories,
      mockStore: container.mockStore,
    }),
    [container]
  );

  return (
    <ErrorBoundary
      scope="global"
      fallback={({ error, reset }) => (
        <div className="flex min-h-screen items-center justify-center bg-[var(--apple-canvas)] p-6">
          <ErrorState
            title="Application Error"
            message={error.message}
            retryLabel="Reload view"
            onRetry={reset}
          />
        </div>
      )}
    >
      <SpecularGlowEffect />
      <QueryClientProvider client={queryClient}>
        <HydrationBoundary state={dehydratedState}>
          <RepositoryProvider value={repoContextValue}>
            {useNextRouter ? (
              <NextWorkspaceBridge
                initialUserId={initialUserId}
                initialSnapshot={initialSnapshot}
                initialServerNow={initialServerNow}
                initialLang={initialLang}
                initialTheme={initialTheme}
                initialLatinDigits={initialLatinDigits}
                syncServerSession={syncServerSession}
              >
                {children}
              </NextWorkspaceBridge>
            ) : (
              <WorkspaceProvider
                initialUserId={initialUserId}
                initialSnapshot={initialSnapshot}
                initialServerNow={initialServerNow}
                initialLang={initialLang}
                initialTheme={initialTheme}
                initialLatinDigits={initialLatinDigits}
                syncServerSession={syncServerSession}
              >
                {children}
              </WorkspaceProvider>
            )}
          </RepositoryProvider>
        </HydrationBoundary>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};
