'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, X } from 'lucide-react';

export interface ToastNotice {
  id: string;
  message: string;
  problem?: boolean;
  undo?: () => void;
}

export interface ToastStackProps {
  items: ReadonlyArray<ToastNotice>;
  onDismiss: (id: string) => void;
  undoLabel?: string;
  dismissLabel?: string;
}

export const ToastStack: React.FC<ToastStackProps> = ({
  items,
  onDismiss,
  undoLabel = 'Undo',
  dismissLabel = 'Dismiss',
}) => (
  <div
    className="pointer-events-none fixed bottom-5 end-5 z-[60] flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2"
    role="status"
    aria-live="polite"
  >
    {items.map((toast) => (
      <div
        key={toast.id}
        className={`apple-toast-enter pointer-events-auto flex items-center gap-3 rounded-[18px] px-4 py-3 text-xs font-medium ${
          toast.problem
            ? 'bg-[var(--apple-red-solid)] text-white shadow-[var(--apple-glass-shadow)]'
            : 'apple-glass-popover text-[var(--apple-text)]'
        }`}
      >
        {toast.problem ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-white" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--apple-green-solid)]" />
        )}
        <span className="flex-1 leading-relaxed">{toast.message}</span>
        {toast.undo && (
          <button
            type="button"
            onClick={() => {
              toast.undo?.();
              onDismiss(toast.id);
            }}
            className={`apple-chip inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
              toast.problem
                ? 'bg-white/20 text-white hover:bg-white/30'
                : 'bg-[var(--apple-blue-tint)] text-[var(--apple-blue)]'
            }`}
          >
            <RotateCcw className="h-3 w-3" />
            {undoLabel}
          </button>
        )}
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label={dismissLabel}
          className={`rounded-full p-1 transition-all duration-150 hover:scale-110 active:scale-90 ${
            toast.problem
              ? 'text-white/80 hover:bg-white/15 hover:text-white'
              : 'text-[var(--apple-text-muted)] hover:bg-[var(--apple-fill-tertiary)] hover:text-[var(--apple-text)]'
          }`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    ))}
  </div>
);
