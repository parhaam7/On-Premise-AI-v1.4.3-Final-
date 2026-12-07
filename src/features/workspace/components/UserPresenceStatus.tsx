'use client';

import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useWorkspace } from '../hooks/WorkspaceContext.tsx';
import { formatExactTimestamp, formatRelativeTime } from '../domain/i18n.ts';

/**
 * Shared lightweight live clock ticker (5s cadence) initialized from SSR `initialNow`
 * so server render and client hydration match deterministically before live updates begin.
 */
function useLiveNow(initialNow: number, intervalMs = 5000): number {
  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export interface UserPresenceStatusProps {
  online: boolean;
  active?: boolean;
  lastActivity: number | null | undefined;
  /** 'stacked' fits compact cells; 'inline' fits headers; 'badge' renders only the Online/Offline indicator */
  variant?: 'stacked' | 'inline' | 'badge';
  /** Optionally display exact localized clock timestamp below/beside the relative time */
  showExact?: boolean;
}

export const UserPresenceStatus: React.FC<UserPresenceStatusProps> = ({
  online,
  active = true,
  lastActivity,
  variant = 'stacked',
  showExact = false,
}) => {
  const { db, lang, latinDigits, serverNow, tr } = useWorkspace();
  const now = useLiveNow(serverNow, 5000);

  const isOnline = Boolean(active && online);
  const relativeStr = formatRelativeTime(lastActivity, lang, latinDigits, now);
  const exactStr = formatExactTimestamp(lastActivity, lang, latinDigits, db.settings.timezone);

  const badge = (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${
        isOnline
          ? 'bg-[var(--apple-green-tint)] text-[var(--apple-green)]'
          : 'bg-[var(--apple-fill-quaternary)] text-[var(--apple-text-muted)]'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          isOnline ? 'bg-[var(--apple-green-solid)]' : 'bg-[var(--apple-text-muted)]/55'
        }`}
      />
      <span>{isOnline ? tr('Online', 'آنلاین') : tr('Offline', 'آفلاین')}</span>
    </span>
  );

  if (variant === 'badge') {
    return <div className="inline-flex items-center">{badge}</div>;
  }

  if (variant === 'inline') {
    return (
      <div className="inline-flex flex-wrap items-center gap-2" title={exactStr}>
        {badge}
        <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[var(--m3-text-secondary)]">
          <Clock className="h-3 w-3 text-[var(--m3-text-muted)]" />
          <span>{relativeStr}</span>
        </span>
        {showExact && (
          <span className="font-mono text-[10.5px] tabular-nums text-[var(--m3-text-muted)] ltr-isolate">
            ({exactStr})
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1" title={exactStr}>
      {badge}
      <div className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[var(--m3-text-muted)] whitespace-nowrap">
        <Clock className="h-3 w-3 shrink-0 opacity-70" />
        <span>
          {isOnline ? tr(`Active ${relativeStr}`, `فعال ${relativeStr}`) : relativeStr}
        </span>
      </div>
      {showExact && (
        <div className="font-mono text-[10px] tabular-nums text-[var(--m3-text-muted)]/85 ltr-isolate">
          {exactStr}
        </div>
      )}
    </div>
  );
};

export const UserLastActivity: React.FC<{
  lastActivity: number | null | undefined;
  online?: boolean;
  active?: boolean;
}> = ({ lastActivity, online = false, active = true }) => {
  const { db, lang, latinDigits, serverNow } = useWorkspace();
  const now = useLiveNow(serverNow, 5000);
  const isOnline = Boolean(active && online);
  const relativeStr = formatRelativeTime(lastActivity, lang, latinDigits, now);
  const exactStr = formatExactTimestamp(lastActivity, lang, latinDigits, db.settings.timezone);

  return (
    <span
      title={exactStr}
      className={`inline-flex items-center gap-1.5 font-mono text-[11.5px] tabular-nums whitespace-nowrap ${
        isOnline ? 'font-medium text-[var(--m3-text)]' : 'text-[var(--m3-text-muted)]'
      }`}
    >
      <Clock className="h-3 w-3 shrink-0 opacity-70" />
      <span>{relativeStr}</span>
    </span>
  );
};
