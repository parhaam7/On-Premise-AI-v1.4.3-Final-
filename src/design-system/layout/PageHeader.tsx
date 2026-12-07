import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { cn } from '@shared/index.ts';

export interface PageHeaderProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  title: string;
  subtitle?: string;
  backLabel?: string;
  onBack?: () => void;
  actions?: React.ReactNode;
  toolbar?: React.ReactNode;
  ref?: React.Ref<HTMLElement>;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  backLabel,
  onBack,
  actions,
  toolbar,
  className,
  ref,
  ...rest
}) => (
  <header ref={ref} className={cn('relative z-20 mb-5 space-y-4', className)} {...rest}>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {onBack && backLabel && (
          <button
            type="button"
            onClick={onBack}
            className="apple-chip group mb-1.5 -ms-2 inline-flex items-center gap-0.5 rounded-full px-2.5 py-0.5 text-[13px] font-medium text-[var(--apple-blue)] hover:bg-[var(--apple-blue-tint)]"
          >
            <ChevronLeft
              className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5 rtl:rotate-180 rtl:group-hover:translate-x-0.5"
              strokeWidth={2.2}
            />
            <span>{backLabel}</span>
          </button>
        )}
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[var(--apple-text)] text-balance sm:text-[30px] sm:leading-[1.15]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-3xl text-[13.5px] leading-relaxed text-[var(--apple-text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
    {toolbar && <div className="flex flex-wrap items-center justify-between gap-2.5">{toolbar}</div>}
  </header>
);
