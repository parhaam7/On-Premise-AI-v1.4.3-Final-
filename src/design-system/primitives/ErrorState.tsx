import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { cn } from '@shared/index.ts';

export interface ErrorStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  ref?: React.Ref<HTMLDivElement>;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load view',
  message,
  retryLabel = 'Retry',
  onRetry,
  className,
  ref,
  ...rest
}) => (
  <div
    ref={ref}
    role="alert"
    className={cn(
      'm3-card mx-auto flex max-w-lg flex-col items-center justify-center px-6 py-12 text-center',
      className
    )}
    {...rest}
  >
    <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-[16px] bg-[var(--apple-red-tint)] text-[var(--apple-red)]">
      <AlertTriangle className="h-5 w-5" />
    </div>
    <h2 className="font-display text-[16px] font-semibold text-[var(--apple-text)]">{title}</h2>
    <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--apple-text-secondary)]">
      {message}
    </p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="m3-btn-filled mt-5 text-xs">
        <RotateCcw className="h-3.5 w-3.5" />
        <span>{retryLabel}</span>
      </button>
    )}
  </div>
);
