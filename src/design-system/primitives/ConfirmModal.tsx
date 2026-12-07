'use client';

import React, { useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn, useFocusTrap } from '@shared/index.ts';

export interface ConfirmModalProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  open: boolean;
  title: string;
  description: string;
  impact?: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  ref?: React.Ref<HTMLDivElement>;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  impact,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = true,
  onConfirm,
  onCancel,
  className,
  ref,
  ...rest
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap({ open, containerRef: panelRef, onEscape: onCancel });

  if (!open) return null;

  return (
    <div
      ref={ref}
      className={cn('fixed inset-0 z-50 flex items-center justify-center p-4', className)}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      {...rest}
    >
      <div
        className="apple-backdrop-enter fixed inset-0 bg-black/38 backdrop-blur-[4px]"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="apple-glass-popover apple-alert-enter relative z-10 w-full max-w-[400px] rounded-[28px] p-6 outline-none"
      >
        <div
          className={`mb-3.5 flex h-11 w-11 items-center justify-center rounded-[14px] ${
            danger
              ? 'bg-[var(--apple-red-tint)] text-[var(--apple-red)]'
              : 'bg-[var(--apple-blue-tint)] text-[var(--apple-blue)]'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h2
          id={titleId}
          className="font-display text-[19px] font-semibold tracking-tight text-[var(--apple-text)]"
        >
          {title}
        </h2>
        {impact && (
          <div className="mt-3 flex items-start gap-2.5 rounded-[14px] bg-[var(--apple-red-tint)] p-3 text-xs font-medium text-[var(--m3-on-error-container)]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--apple-red)]" />
            <span>{impact}</span>
          </div>
        )}
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--apple-text-secondary)]">
          {description}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onCancel} className="m3-btn-tonal !py-2.5 text-sm">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              danger
                ? 'apple-interactive-glow rounded-full border border-white/20 bg-[var(--apple-red-solid)] px-4 py-2.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-105'
                : 'm3-btn-filled !py-2.5 text-sm'
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
