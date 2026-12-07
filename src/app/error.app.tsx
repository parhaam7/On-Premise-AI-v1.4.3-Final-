'use client';

import { useEffect } from 'react';
import { logger, normalizeUnknownError } from '@core/index.ts';
import { ErrorState } from '@ds/index.ts';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const normalized = normalizeUnknownError(error);
    logger.error('app.route_error', {
      code: normalized.code,
      message: normalized.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[var(--apple-canvas)] p-6">
      <ErrorState
        title="Something went wrong"
        message={error.message || 'An unexpected error occurred while rendering this route.'}
        retryLabel="Try again"
        onRetry={reset}
      />
    </div>
  );
}
