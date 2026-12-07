'use client';

import React from 'react';
import { Calendar, CheckCircle2, Clock, PauseCircle } from 'lucide-react';
import { useNow } from '@shared/index.ts';
import { useWorkspace } from '../hooks/WorkspaceContext.tsx';
import {
  evaluateRoleSchedule,
  formatRoleScheduleSummary,
  formatScheduleConditionSummary,
  getEffectiveScheduleConditions,
} from '../domain/logic.ts';
import { formatIsoDateShort, pickText, WEEKDAY_LABELS } from '../domain/i18n.ts';
import type { RoleSchedule } from '../domain/types.ts';

export interface RoleScheduleBadgeProps {
  schedule?: RoleSchedule;
  roleActive?: boolean;
  /** Compact fits table cells with pill; inline renders unboxed 2-line status; status renders single-line minimal status with hover summary; full shows full plain-language schedule readback */
  variant?: 'compact' | 'inline' | 'status' | 'full';
  nowMs?: number;
}

export const RoleScheduleBadge: React.FC<RoleScheduleBadgeProps> = ({
  schedule,
  roleActive = true,
  variant = 'compact',
  nowMs,
}) => {
  const { lang, latinDigits, tr } = useWorkspace();
  const fallbackNow = useNow();
  const evalResult = evaluateRoleSchedule(schedule, nowMs ?? fallbackNow);

  const nextDayLabel = evalResult.nextWindow
    ? WEEKDAY_LABELS[evalResult.nextWindow.dayOfWeek]
    : undefined;
  const nextWindowStr = evalResult.nextWindow
    ? `${nextDayLabel ? pickText(nextDayLabel.short, lang) : ''} ${evalResult.nextWindow.start}`
    : null;

  let toneClass = 'bg-[var(--apple-fill-quaternary)] text-[var(--apple-text-muted)]';
  let textToneClass = 'text-[var(--apple-text-muted)]';
  let label: string;
  let Icon: typeof PauseCircle;

  if (!roleActive) {
    label = tr('Paused', 'متوقف');
    Icon = PauseCircle;
  } else if (evalResult.state === 'active') {
    toneClass = 'bg-[var(--apple-green-tint)] text-[var(--apple-green)]';
    textToneClass = 'text-[var(--apple-green)]';
    label = tr('Active now', 'اکنون فعال');
    Icon = CheckCircle2;
  } else if (evalResult.state === 'outside_window') {
    toneClass = 'bg-[var(--apple-orange-tint)] text-[var(--apple-orange)]';
    textToneClass = 'text-[var(--apple-orange)]';
    label =
      variant === 'compact' || variant === 'inline' || variant === 'status'
        ? tr('Outside hours', 'خارج از ساعت')
        : nextWindowStr
        ? tr(`Outside hours · Next ${nextWindowStr}`, `خارج از ساعت · بعدی ${nextWindowStr}`)
        : tr('Outside schedule', 'خارج از بازه');
    Icon = Clock;
  } else if (evalResult.state === 'scheduled') {
    toneClass = 'bg-[var(--apple-blue-tint)] text-[var(--apple-blue-text-on-tint)] dark:text-[#66B2FF]';
    textToneClass = 'text-[var(--apple-blue)]';
    label = schedule
      ? tr(
          `Starts ${formatIsoDateShort(schedule.startDate, lang, latinDigits)}`,
          `شروع ${formatIsoDateShort(schedule.startDate, lang, latinDigits)}`
        )
      : tr('Scheduled', 'زمان‌بندی‌شده');
    Icon = Calendar;
  } else {
    label = tr('Ended', 'پایان‌یافته');
    Icon = PauseCircle;
  }

  const badge = (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums whitespace-nowrap ${toneClass}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span className="truncate">{label}</span>
    </span>
  );

  const fullSummary = formatRoleScheduleSummary(schedule, lang, latinDigits);
  const conditions = schedule ? getEffectiveScheduleConditions(schedule) : [];

  if (variant === 'status') {
    const hoverTitle =
      roleActive && evalResult.state === 'outside_window' && nextWindowStr
        ? `${tr('Next', 'بعدی')} ${nextWindowStr} · ${fullSummary}`
        : fullSummary;
    return (
      <span
        title={hoverTitle}
        className={`inline-flex max-w-full items-center gap-1.5 text-[12.5px] font-medium tabular-nums whitespace-nowrap ${textToneClass}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </span>
    );
  }

  if (variant === 'compact' || variant === 'inline') {
    const firstCondition = conditions[0];
    const baseCompactDetail = !schedule
      ? tr('Unlimited · 24/7', 'نامحدود · ۲۴/۷')
      : schedule.repeatEnabled && firstCondition
      ? `${schedule.unlimited ? tr('Unlimited', 'نامحدود') + ' · ' : ''}${formatScheduleConditionSummary(
          firstCondition,
          lang
        )}${conditions.length > 1 ? ` (+${conditions.length - 1})` : ''}`
      : schedule.unlimited
      ? tr('Unlimited · 24/7', 'نامحدود · ۲۴/۷')
      : `${formatIsoDateShort(schedule.startDate, lang, latinDigits)} – ${formatIsoDateShort(
          schedule.endDate,
          lang,
          latinDigits
        )}`;

    const compactDetail =
      roleActive && evalResult.state === 'outside_window' && nextWindowStr
        ? `${tr('Next', 'بعدی')} ${nextWindowStr} · ${baseCompactDetail}`
        : baseCompactDetail;

    if (variant === 'inline') {
      return (
        <div className="min-w-0 space-y-0.5" title={fullSummary}>
          <div
            className={`inline-flex max-w-full items-center gap-1.5 text-[12px] font-medium tabular-nums whitespace-nowrap ${textToneClass}`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </div>
          <div className="truncate text-[11px] text-[var(--apple-text-muted)] tabular-nums">
            {compactDetail}
          </div>
        </div>
      );
    }

    return (
      <div className="min-w-0 space-y-1" title={fullSummary}>
        {badge}
        <div className="truncate text-[11px] text-[var(--m3-text-muted)] tabular-nums">
          {compactDetail}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {badge}
      <div className="text-xs text-[var(--m3-text-secondary)] tabular-nums">{fullSummary}</div>
    </div>
  );
};
