'use client';

import { useEffect } from 'react';
import { logger, normalizeUnknownError } from '@core/index.ts';
import { ErrorState } from '@ds/index.ts';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const normalized = normalizeUnknownError(error);
    logger.error('app.global_error', {
      code: normalized.code,
      message: normalized.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <html lang="en" dir="ltr">
      <body className="min-h-screen bg-[#F2F4F8] text-[#1D1D1F] antialiased">
        <div className="flex min-h-screen items-center justify-center p-6">
          <ErrorState
            title="Application Error"
            message={error.message || 'A critical error prevented the control plane from rendering.'}
            retryLabel="Reload application"
            onRetry={reset}
          />
        </div>
      </body>
    </html>
  );
}
