import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@shared/index.ts';

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  action?: React.ReactNode;
  ref?: React.Ref<HTMLDivElement>;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
  className,
  ref,
  ...rest
}) => (
  <div
    ref={ref}
    className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}
    {...rest}
  >
    <div className="mb-3.5 flex h-13 w-13 items-center justify-center rounded-[16px] bg-[var(--apple-fill-quaternary)] text-[var(--apple-text-muted)]">
      <Inbox className="h-6 w-6" strokeWidth={1.7} />
    </div>
    <p className="font-display text-[15px] font-semibold text-[var(--apple-text)]">{title}</p>
    {description && (
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--apple-text-secondary)]">
        {description}
      </p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
