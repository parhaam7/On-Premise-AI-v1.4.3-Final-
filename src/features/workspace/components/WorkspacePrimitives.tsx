'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  ConfirmModal as DsConfirmModal,
  Drawer as DsDrawer,
  ToastStack,
  type ConfirmModalProps,
  type DrawerProps,
} from '@ds/index.ts';
import { useWorkspace } from '../hooks/WorkspaceContext.tsx';
import { formatNum, formatResetCountdown, formatUsd } from '../domain/i18n.ts';

export const UsageBar: React.FC<{
  used: number;
  cap: number | null | undefined;
  unit: 'usd' | 'requests' | 'tokens';
  label?: string;
  windowType?: 'hourly' | 'five' | 'daily' | 'weekly' | 'monthly';
  compact?: boolean;
}> = ({ used, cap, unit, label, windowType = 'daily', compact = false }) => {
  const { lang, latinDigits, serverNow, tr } = useWorkspace();
  const fmt = (v: number) => {
    if (unit === 'usd') return formatUsd(v, lang, latinDigits);
    if (unit === 'tokens') {
      const compactStr = formatNum(Math.round(v), lang, latinDigits, {
        notation: 'compact',
        maximumFractionDigits: 1,
      });
      return `${compactStr} ${tr('tok', 'توکن')}`;
    }
    return `${formatNum(Math.round(v), lang, latinDigits)} ${tr('req', 'درخواست')}`;
  };

  if (cap == null || cap <= 0) {
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--apple-text-secondary)]">
            {label ? `${label} · ` : ''}
            <strong className="font-mono tabular-nums text-[var(--apple-text)] ltr-isolate">
              {fmt(used)}
            </strong>
          </span>
          <span className="text-[var(--apple-text-muted)]">{tr('Unlimited', 'نامحدود')}</span>
        </div>
      </div>
    );
  }

  const pct = Math.min(100, Math.round((used / cap) * 100));
  const state = used >= cap ? 'full' : pct >= 80 ? 'warn' : 'ok';
  const fillClass =
    state === 'full'
      ? 'bg-[var(--apple-red-solid)]'
      : state === 'warn'
      ? 'bg-[var(--apple-orange-solid)]'
      : unit === 'tokens'
      ? 'bg-[var(--apple-green-solid)]'
      : 'bg-[var(--apple-blue)]';
  const textClass =
    state === 'full'
      ? 'text-[var(--apple-red)]'
      : state === 'warn'
      ? 'text-[var(--apple-orange)]'
      : 'text-[var(--apple-text-secondary)]';

  const resetText =
    windowType === 'hourly'
      ? tr('Resets every hour', 'بازنشانی هر ساعت')
      : formatResetCountdown(windowType, lang, latinDigits, serverNow);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="tabular-nums text-[var(--apple-text-secondary)]">
          {label ? `${label} · ` : ''}
          <strong className="font-mono font-semibold text-[var(--apple-text)] ltr-isolate">
            {fmt(used)}
          </strong>{' '}
          <span className="text-[var(--apple-text-muted)]">
            {tr('of', 'از')} <span className="font-mono ltr-isolate">{fmt(cap)}</span>
          </span>
        </span>
        <span className={`font-mono font-semibold tabular-nums ${textClass}`}>
          {formatNum(pct, lang, latinDigits)}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--apple-fill-tertiary)]"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${fillClass}`}
          style={{ width: `${Math.max(pct, pct > 0 ? 3 : 0)}%` }}
        />
      </div>
      {!compact && (
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--apple-text-muted)]">
          <span>{resetText}</span>
          {state === 'full' && (
            <span className="font-semibold text-[var(--apple-red)]">
              {tr('Limit reached', 'به سقف رسیده')}
            </span>
          )}
          {state === 'warn' && (
            <span className="font-semibold text-[var(--apple-orange)]">
              {tr('Approaching limit', 'نزدیک به سقف')}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const ModelChips: React.FC<{
  models: string[];
  patterns?: string[];
  max?: number;
}> = ({ models, patterns = [], max = 4 }) => {
  const { copyToClipboard, tr, lang, latinDigits } = useWorkspace();
  const [expanded, setExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!models.length && !patterns.length) {
    return (
      <span className="text-xs text-[var(--apple-text-muted)]">{tr('No models', 'بدون مدل')}</span>
    );
  }

  const visibleModels = max && !expanded ? models.slice(0, max) : models;
  const hiddenCount = max && !expanded ? Math.max(0, models.length - max) : 0;

  const handleCopy = (id: string) => {
    copyToClipboard(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1400);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visibleModels.map((id) => (
        <button
          key={id}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleCopy(id);
          }}
          title={tr('Click to copy model ID', 'برای کپی شناسهٔ مدل کلیک کنید')}
          className="apple-chip inline-flex items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[var(--apple-separator)] bg-[var(--apple-surface-secondary)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--apple-text)] hover:border-[var(--apple-blue)]/50 hover:bg-[var(--apple-blue-tint)] hover:text-[var(--apple-blue)] ltr-isolate"
        >
          <span>{id}</span>
          {copiedId === id ? (
            <Check className="h-3 w-3 shrink-0 text-[var(--apple-green)]" />
          ) : (
            <Copy className="h-2.5 w-2.5 shrink-0 opacity-45" />
          )}
        </button>
      ))}
      {patterns.map((p) => (
        <button
          key={`pat-${p}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleCopy(p);
          }}
          className="apple-chip inline-flex items-center gap-1.5 whitespace-nowrap rounded-[8px] bg-[var(--apple-indigo-tint)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--m3-on-tertiary-container)] ltr-isolate"
        >
          <span>{p}</span>
          <Copy className="h-2.5 w-2.5 shrink-0 opacity-60" />
        </button>
      ))}
      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(true);
          }}
          className="apple-chip rounded-[8px] bg-[var(--apple-fill-tertiary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--apple-text-secondary)] hover:bg-[var(--apple-fill-secondary)] hover:text-[var(--apple-text)]"
        >
          +{formatNum(hiddenCount, lang, latinDigits)}
        </button>
      )}
    </div>
  );
};

export const CopyField: React.FC<{
  label: string;
  value: string;
  hint?: string;
}> = ({ label, value, hint }) => {
  const { copyToClipboard, tr } = useWorkspace();
  const [done, setDone] = useState(false);
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-[var(--apple-text-secondary)]">{label}</div>
      <div className="flex items-center justify-between gap-2 rounded-[14px] border border-[var(--apple-separator)] bg-[var(--apple-surface-secondary)] px-3.5 py-2 transition-colors hover:border-[var(--apple-blue)]/35">
        <code className="truncate font-mono text-xs text-[var(--apple-text)] ltr-isolate">
          {value}
        </code>
        <button
          type="button"
          onClick={() => {
            copyToClipboard(value);
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          }}
          className="m3-btn-tonal !px-3 !py-1 shrink-0 whitespace-nowrap text-xs"
        >
          {done ? (
            <Check className="h-3.5 w-3.5 text-[var(--apple-green)]" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-[var(--apple-text-muted)]" />
          )}
          <span>{done ? tr('Copied', 'کپی شد') : tr('Copy', 'کپی')}</span>
        </button>
      </div>
      {hint && <p className="text-xs text-[var(--apple-text-muted)]">{hint}</p>}
    </div>
  );
};

export const Drawer: React.FC<Omit<DrawerProps, 'closeLabel'>> = (props) => {
  const { tr } = useWorkspace();
  return <DsDrawer {...props} closeLabel={tr('Close', 'بستن')} />;
};

export const ConfirmModal: React.FC<Omit<ConfirmModalProps, 'cancelLabel'>> = (props) => {
  const { tr } = useWorkspace();
  return <DsConfirmModal {...props} cancelLabel={tr('Cancel', 'انصراف')} />;
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast, tr } = useWorkspace();
  if (!toasts.length) return null;
  return (
    <ToastStack
      items={toasts}
      onDismiss={dismissToast}
      undoLabel={tr('Undo', 'برگرداندن')}
      dismissLabel={tr('Dismiss', 'بستن')}
    />
  );
};
