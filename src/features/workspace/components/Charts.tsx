'use client';

import React, { useMemo, useState } from 'react';
import { useWorkspace } from '../hooks/WorkspaceContext.tsx';
import { formatCompact, formatDate, formatNum, formatUsd } from '../domain/i18n.ts';
import { computeNiceChartMax, type ChartBucket } from '../domain/logic.ts';
import type { ChartGranularity, ChartMetric } from '../domain/types.ts';

const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

export const TimeSeriesChart: React.FC<{
  buckets: ChartBucket[];
  metric: ChartMetric;
  chartType: 'area' | 'bar';
  granularity: ChartGranularity;
  height?: number;
  viewWidth?: number;
}> = ({ buckets, metric, chartType, granularity, height = 310, viewWidth = 700 }) => {
  const { db, lang, latinDigits, tr } = useWorkspace();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const formatVal = (v: number) => {
    if (metric === 'cost') return formatUsd(v, lang, latinDigits);
    if (metric === 'latency') return `${formatNum(Math.round(v), lang, latinDigits)} ms`;
    return formatCompact(v, lang, latinDigits);
  };

  const formatBucketTime = (ts: number) => {
    if (granularity === 'minute') {
      return formatDate(ts, lang, latinDigits, db.settings.timezone, {
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    if (granularity === 'hour') {
      return formatDate(ts, lang, latinDigits, db.settings.timezone, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
      });
    }
    return formatDate(ts, lang, latinDigits, db.settings.timezone, {
      month: 'short',
      day: 'numeric',
    });
  };

  const primarySeries = useMemo(
    () =>
      buckets.map((b) =>
        metric === 'tokens'
          ? b.input
          : metric === 'cost'
          ? b.cost
          : metric === 'latency'
          ? b.latencyAvg
          : b.requests
      ),
    [buckets, metric]
  );

  const secondarySeries = useMemo(
    () => (metric === 'tokens' ? buckets.map((b) => b.output) : null),
    [buckets, metric]
  );

  const seriesTotals = useMemo(() => {
    let input = 0;
    let output = 0;
    let cost = 0;
    let requests = 0;
    let latencyWeighted = 0;
    for (const b of buckets) {
      input += b.input;
      output += b.output;
      cost += b.cost;
      requests += b.requests;
      latencyWeighted += b.latencyAvg * b.requests;
    }
    return {
      input,
      output,
      cost,
      requests,
      latencyAvg: requests > 0 ? Math.round(latencyWeighted / requests) : 0,
    };
  }, [buckets]);

  const maxVal = useMemo(() => {
    const peak = Math.max(
      0,
      ...primarySeries.map((v, i) =>
        chartType === 'bar' && secondarySeries ? v + (secondarySeries[i] ?? 0) : v
      ),
      ...(secondarySeries && chartType === 'area' ? secondarySeries : [])
    );
    return computeNiceChartMax(peak, metric);
  }, [primarySeries, secondarySeries, chartType, metric]);

  const width = viewWidth;
  const padL = 66;
  const padR = 22;
  const padT = 18;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const barWidth = Math.max(6, Math.min(34, (plotW / Math.max(1, buckets.length)) * 0.64));
  const xInset = chartType === 'bar' ? Math.ceil(barWidth / 2) + 8 : 0;
  const innerPlotW = Math.max(1, plotW - xInset * 2);

  const getX = (i: number) =>
    buckets.length <= 1
      ? padL + plotW / 2
      : padL + xInset + (innerPlotW * i) / (buckets.length - 1);
  const getY = (v: number) => padT + plotH * (1 - Math.min(1, v / maxVal));

  const buildPath = (series: number[]) => {
    if (!series.length) return '';
    return series
      .map((v, i) => {
        const x = getX(i);
        const y = getY(v);
        if (i === 0) return `M ${x} ${y}`;
        const prevX = getX(i - 1);
        const prevY = getY(series[i - 1] ?? v);
        const mid = (prevX + x) / 2;
        return `C ${mid} ${prevY}, ${mid} ${y}, ${x} ${y}`;
      })
      .join(' ');
  };

  const tickIndices = useMemo(() => {
    if (buckets.length <= 1) return [0];
    const count = buckets.length <= 7 ? buckets.length : Math.min(6, buckets.length);
    return [
      ...new Set(
        Array.from({ length: count }, (_, i) => Math.round((i * (buckets.length - 1)) / (count - 1)))
      ),
    ];
  }, [buckets.length]);

  const hovered = hoverIdx !== null ? buckets[hoverIdx] : null;

  return (
    <div className="relative w-full select-none" dir="ltr">
      <div key={`${metric}-${chartType}-${granularity}`} className="apple-chart-reveal">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={tr('Activity chart', 'نمودار فعالیت')}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal grid lines & Y axis labels */}
          {[0, 1, 2, 3, 4].map((step) => {
            const val = (maxVal / 4) * step;
            const y = getY(val);
            return (
              <g key={step}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="var(--m3-outline-subtle)"
                  strokeDasharray={step > 0 ? '3 4' : undefined}
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[var(--apple-text-secondary)] font-mono text-[12.5px] tabular-nums"
                >
                  {formatVal(val)}
                </text>
              </g>
            );
          })}

          {/* Area / Line Chart */}
          {chartType === 'area' && buckets.length > 0 && (
            <>
              <defs>
                <linearGradient id="m3AreaPrimary" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="m3AreaSecondary" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-2)" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="var(--chart-2)" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {buckets.length > 1 && (
                <path
                  d={`${buildPath(primarySeries)} L ${getX(buckets.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`}
                  fill="url(#m3AreaPrimary)"
                />
              )}
              <path
                d={buildPath(primarySeries)}
                fill="none"
                stroke="var(--chart-1)"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              {secondarySeries && (
                <>
                  {buckets.length > 1 && (
                    <path
                      d={`${buildPath(secondarySeries)} L ${getX(buckets.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`}
                      fill="url(#m3AreaSecondary)"
                    />
                  )}
                  <path
                    d={buildPath(secondarySeries)}
                    fill="none"
                    stroke="var(--chart-2)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </>
              )}
            </>
          )}

          {/* Stacked / Single Bar Chart */}
          {chartType === 'bar' &&
            buckets.map((_, i) => {
              const cx = getX(i);
              const pVal = primarySeries[i] ?? 0;
              const sVal = secondarySeries ? (secondarySeries[i] ?? 0) : 0;
              const totalH = plotH * Math.min(1, (pVal + sVal) / maxVal);
              const pH = plotH * Math.min(1, pVal / maxVal);
              const sH = Math.max(0, totalH - pH);
              const isHot = hoverIdx === i;
              return (
                <g
                  key={i}
                  opacity={hoverIdx === null || isHot ? 1 : 0.45}
                  className="transition-opacity duration-200"
                >
                  {pH > 0 && (
                    <rect
                      x={cx - barWidth / 2}
                      y={padT + plotH - pH}
                      width={barWidth}
                      height={Math.max(3, pH)}
                      rx={Math.min(4, barWidth / 2)}
                      fill="var(--chart-1)"
                      className="transition-all duration-200"
                    />
                  )}
                  {sH > 0 && (
                    <rect
                      x={cx - barWidth / 2}
                      y={padT + plotH - pH - sH}
                      width={barWidth}
                      height={Math.max(3, sH)}
                      rx={Math.min(4, barWidth / 2)}
                      fill="var(--chart-2)"
                      className="transition-all duration-200"
                    />
                  )}
                </g>
              );
            })}

          {/* Hover crosshair & active dots */}
          {hoverIdx !== null && buckets[hoverIdx] && (
            <g>
              <line
                x1={getX(hoverIdx)}
                x2={getX(hoverIdx)}
                y1={padT}
                y2={padT + plotH}
                stroke="var(--m3-outline)"
                strokeDasharray="3 3"
              />
              <circle
                cx={getX(hoverIdx)}
                cy={getY(primarySeries[hoverIdx] ?? 0)}
                r="5.5"
                fill="var(--chart-1)"
                stroke="var(--m3-surface)"
                strokeWidth="2.5"
              />
              {secondarySeries && chartType === 'area' && (
                <circle
                  cx={getX(hoverIdx)}
                  cy={getY(secondarySeries[hoverIdx] ?? 0)}
                  r="5"
                  fill="var(--chart-2)"
                  stroke="var(--m3-surface)"
                  strokeWidth="2.5"
                />
              )}
            </g>
          )}

          {/* X axis ticks */}
          {tickIndices.map((idx) => {
            const bucket = buckets[idx];
            if (!bucket) return null;
            return (
              <text
                key={idx}
                x={getX(idx)}
                y={height - 10}
                textAnchor="middle"
                className="fill-[var(--apple-text-secondary)] font-mono text-[12.5px] tabular-nums"
              >
                {formatBucketTime(bucket.time)}
              </text>
            );
          })}

          {/* Invisible pointer hit zones */}
          {buckets.map((_, i) => {
            const stepW = buckets.length <= 1 ? plotW : plotW / (buckets.length - 1);
            const x = Math.max(padL, getX(i) - stepW / 2);
            return (
              <rect
                key={`hit-${i}`}
                x={x}
                y={padT}
                width={stepW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>
      </div>

      {/* Floating Apple Glass Tooltip */}
      {hovered && hoverIdx !== null && (
        <div
          className="apple-glass-popover apple-popover-enter pointer-events-none absolute top-2 z-20 rounded-[14px] px-3.5 py-2.5 text-[13px]"
          style={{
            left: hoverIdx > buckets.length * 0.65 ? '16px' : undefined,
            right: hoverIdx <= buckets.length * 0.65 ? '16px' : undefined,
          }}
          dir={lang === 'fa' ? 'rtl' : 'ltr'}
        >
          <div className="font-semibold text-[var(--apple-text)]">
            {formatBucketTime(hovered.time)}
          </div>
          <div className="mt-1.5 space-y-1 font-mono text-[12.5px] tabular-nums text-[var(--apple-text-secondary)]">
            {metric === 'tokens' ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--chart-1)]" />
                  <span>
                    {tr('Input', 'ورودی')}:{' '}
                    <strong className="text-[var(--apple-text)]">
                      {formatNum(hovered.input, lang, latinDigits)}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--chart-2)]" />
                  <span>
                    {tr('Output', 'خروجی')}:{' '}
                    <strong className="text-[var(--apple-text)]">
                      {formatNum(hovered.output, lang, latinDigits)}
                    </strong>
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--chart-1)]" />
                <strong className="text-[var(--apple-text)]">
                  {metric === 'cost'
                    ? formatUsd(hovered.cost, lang, latinDigits)
                    : metric === 'latency'
                    ? `${formatNum(hovered.latencyAvg, lang, latinDigits)} ms`
                    : `${formatNum(hovered.requests, lang, latinDigits)} ${tr('requests', 'درخواست')}`}
                </strong>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Enlarged Legend with Period Totals */}
      <div
        className="mt-4 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-[14px] text-[var(--apple-text-secondary)]"
        dir={lang === 'fa' ? 'rtl' : 'ltr'}
      >
        {metric === 'tokens' ? (
          <>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[var(--chart-1)]" />
              <span className="font-medium">{tr('Input tokens', 'توکن ورودی')}</span>
              <span className="font-mono text-[13.5px] font-semibold tabular-nums text-[var(--apple-text)]">
                {formatCompact(seriesTotals.input, lang, latinDigits)}
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[var(--chart-2)]" />
              <span className="font-medium">{tr('Output tokens', 'توکن خروجی')}</span>
              <span className="font-mono text-[13.5px] font-semibold tabular-nums text-[var(--apple-text)]">
                {formatCompact(seriesTotals.output, lang, latinDigits)}
              </span>
            </span>
          </>
        ) : (
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[var(--chart-1)]" />
            <span className="font-medium">
              {metric === 'cost'
                ? tr('USD Spend', 'هزینه دلاری')
                : metric === 'latency'
                ? tr('Avg Latency', 'میانگین زمان پاسخ')
                : tr('Requests', 'تعداد درخواست')}
            </span>
            <span className="font-mono text-[13.5px] font-semibold tabular-nums text-[var(--apple-text)] ltr-isolate">
              {metric === 'cost'
                ? formatUsd(seriesTotals.cost, lang, latinDigits)
                : metric === 'latency'
                ? `${formatNum(seriesTotals.latencyAvg, lang, latinDigits)} ms`
                : formatNum(seriesTotals.requests, lang, latinDigits)}
            </span>
          </span>
        )}
      </div>
    </div>
  );
};

export const DistributionChart: React.FC<{
  items: Array<{ id: string; label: string; value: number; share: number }>;
  metric: ChartMetric;
  mode?: 'donut' | 'bars';
}> = ({ items, metric, mode = 'donut' }) => {
  const { lang, latinDigits, tr } = useWorkspace();
  const [hotIdx, setHotIdx] = useState<number | null>(null);

  const fmtVal = (v: number) => {
    if (metric === 'cost') return formatUsd(v, lang, latinDigits);
    if (metric === 'latency') return `${formatNum(Math.round(v), lang, latinDigits)} ms`;
    return formatCompact(v, lang, latinDigits);
  };

  const total = items.reduce((s, item) => s + item.value, 0);

  if (!items.length || total <= 0) {
    return (
      <div className="py-10 text-center text-xs text-[var(--m3-text-muted)]">
        {tr('No usage activity in this timeframe.', 'در این بازه مصرفی ثبت نشده است.')}
      </div>
    );
  }

  if (mode === 'bars') {
    const maxV = Math.max(1, ...items.map((i) => i.value));
    return (
      <div key={`${metric}-bars`} className="apple-chart-reveal w-full space-y-4">
        {items.map((item, idx) => (
          <div key={item.id} className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate text-[13.5px] font-medium text-[var(--apple-text)]">
                {item.label}
              </span>
              <span className="shrink-0 font-mono text-[12.5px] tabular-nums text-[var(--apple-text-secondary)]">
                {fmtVal(item.value)} ·{' '}
                {formatNum(item.share, lang, latinDigits, {
                  style: 'percent',
                  maximumFractionDigits: 1,
                })}
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded-full bg-[var(--m3-surface-high)]">
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${Math.max(4, (item.value / maxV) * 100)}%`,
                  backgroundColor: COLORS[idx % COLORS.length],
                }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const r = 60;
  const C = 2 * Math.PI * r;
  const segments = items.reduce<
    Array<{ item: (typeof items)[number]; idx: number; len: number; offset: number }>
  >((acc, item, idx) => {
    const prev = acc[acc.length - 1];
    const currentOffset = prev ? prev.offset + prev.item.share * C : 0;
    const len = Math.max(3, item.share * C - (items.length > 1 ? 3 : 0));
    acc.push({ item, idx, len, offset: currentOffset });
    return acc;
  }, []);
  const hotItem = hotIdx !== null ? items[hotIdx] : undefined;

  return (
    <div key={metric} className="apple-chart-reveal flex flex-col items-center gap-5">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 156 156" className="h-full w-full -rotate-90">
          <circle
            cx="78"
            cy="78"
            r={r}
            fill="none"
            stroke="var(--m3-surface-high)"
            strokeWidth="16"
          />
          {segments.map(({ item, idx, len, offset: currentOffset }) => {
            const dimmed = hotIdx !== null && hotIdx !== idx;
            return (
              <circle
                key={item.id}
                cx="78"
                cy="78"
                r={r}
                fill="none"
                stroke={COLORS[idx % COLORS.length]}
                strokeWidth={hotIdx === idx ? '19' : '16'}
                strokeDasharray={`${len.toFixed(2)} ${C.toFixed(2)}`}
                strokeDashoffset={(-currentOffset).toFixed(2)}
                opacity={dimmed ? 0.3 : 1}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setHotIdx(idx)}
                onMouseLeave={() => setHotIdx(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-lg font-bold tabular-nums text-[var(--m3-text)]">
            {fmtVal(hotItem ? hotItem.value : total)}
          </span>
          <span className="max-w-[96px] truncate text-[12px] text-[var(--m3-text-muted)]">
            {hotItem
              ? hotItem.label
              : metric === 'cost'
              ? 'USD'
              : metric === 'requests'
              ? tr('Requests', 'درخواست')
              : tr('Tokens', 'توکن')}
          </span>
        </div>
      </div>

      <div className="w-full space-y-1.5">
        {items.map((item, idx) => (
          <div
            key={item.id}
            onMouseEnter={() => setHotIdx(idx)}
            onMouseLeave={() => setHotIdx(null)}
            className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-all duration-200 ${
              hotIdx === idx ? 'scale-[1.015] bg-[var(--m3-surface-low)] shadow-xs' : ''
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: COLORS[idx % COLORS.length] }}
              />
              <span className="truncate font-medium text-[var(--m3-text)]">{item.label}</span>
            </div>
            <span className="shrink-0 font-mono font-medium tabular-nums text-[var(--m3-text-secondary)]">
              {formatNum(item.share, lang, latinDigits, {
                style: 'percent',
                maximumFractionDigits: 1,
              })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

