'use client';

import React from 'react';
import { ErrorBoundary } from '@core/index.ts';
import { ErrorState } from '@ds/index.ts';
import { useWorkspace } from '@features/workspace';
import { ForcePasswordChangeModal } from '@pages/AuthPage.tsx';

export const WorkspaceAuthOverlay: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, route, snapshotError, refetchSnapshot, tr } = useWorkspace();

  if (snapshotError) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <ErrorState
          title={tr('Unable to load workspace', 'بارگذاری فضای کاری ناموفق بود')}
          message={snapshotError.message}
          retryLabel={tr('Retry', 'تلاش مجدد')}
          onRetry={refetchSnapshot}
        />
      </div>
    );
  }

  const viewKey = `${route.page}:${route.id ?? ''}:${route.tab ?? ''}:${currentUser?.id ?? 'anon'}`;

  return (
    <>
      <ErrorBoundary
        scope={`route:${route.page}`}
        resetKeys={[viewKey]}
        fallback={({ error, reset }) => (
          <ErrorState
            title={tr('This section encountered an error', 'این بخش با خطا مواجه شد')}
            message={error.message}
            retryLabel={tr('Try again', 'تلاش مجدد')}
            onRetry={reset}
          />
        )}
      >
        <div className="apple-page-enter">{children}</div>
      </ErrorBoundary>
      {currentUser?.mustChangePassword && <ForcePasswordChangeModal />}
    </>
  );
};
