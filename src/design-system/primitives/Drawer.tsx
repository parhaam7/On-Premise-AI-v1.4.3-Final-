'use client';

import React, { useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn, useFocusTrap } from '@shared/index.ts';

export interface DrawerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  closeLabel?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  ref?: React.Ref<HTMLDivElement>;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-xl',
  closeLabel = 'Close',
  footer,
  children,
  className,
  ref,
  ...rest
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({ open, containerRef: panelRef, onEscape: onClose });

  if (!open) return null;

  return (
    <div
      ref={ref}
      className={cn('fixed inset-0 z-50 flex justify-end sm:p-3', className)}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      {...rest}
    >
      <div
        className="apple-backdrop-enter fixed inset-0 bg-black/32 backdrop-blur-[4px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'apple-sheet-enter relative z-10 flex h-full w-full flex-col overflow-hidden rounded-s-[26px] border border-[var(--apple-separator)] bg-[var(--apple-surface)] shadow-[var(--apple-shadow-sheet)] outline-none sm:rounded-[26px]',
          widthClass
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--apple-separator)] bg-[var(--apple-surface)]/90 px-6 py-4.5 backdrop-blur-md">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-display text-[19px] font-semibold tracking-tight text-[var(--apple-text)]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--apple-text-secondary)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="m3-icon-btn h-8 w-8 shrink-0 bg-[var(--apple-fill-tertiary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--apple-separator)] bg-[var(--apple-surface-secondary)]/70 px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
